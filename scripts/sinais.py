"""Verifica somente URLs públicas. O relatório contém apenas hashes e horários."""
import hashlib
import http.client
import ipaddress
import json
import re
import socket
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen

PLAYER = Path("src/player")
REPORT = Path("sinais.json")


def fontes():
    base = json.loads((PLAYER / "catalogo.json").read_text())["db"]
    retirados = set(base.get("removidos", []))
    canais = base["canais"]
    canais += json.loads((PLAYER / "canais-listas.json").read_text())
    canais += json.loads((PLAYER / "canais-br-novos.ts").read_text().split(" = ", 1)[1].strip().rstrip(";"))
    banco = (PLAYER / "banco.ts").read_text()
    servidor, chave = [re.search(p, banco).group(0) for p in
                       (r'https://[a-z]+\.supabase\.co', r'sb_publishable_[\w-]+')]
    req = Request(servidor + "/rest/v1/rpc/tv_catalogo", b'{"p_versao":0}',
                  {"apikey": chave, "Content-Type": "application/json"})
    try:
        with urlopen(req, timeout=12) as res:
            canais += (json.load(res)["dados"] or {}).get("canais", [])
    except OSError:
        print("Catálogo remoto indisponível, verificando o pacote local.")
    return {c["url"] for c in canais if c["tipo"] == "tv" and c["id"] not in retirados and not c.get("oculto")}


def verificar(url, saltos=0):
    if saltos > 5:
        return None
    u = urlsplit(url)
    if u.scheme not in ("http", "https") or not u.hostname or u.username or u.port not in (None, 80, 443):
        return None
    # Fixar o endereço validado também em cada redirecionamento e variante HLS.
    ip = ipaddress.ip_address(socket.gethostbyname(u.hostname))
    if not ip.is_global or ip.is_multicast:
        return None
    classe = http.client.HTTPSConnection if u.scheme == "https" else http.client.HTTPConnection
    con = classe(u.hostname, u.port, timeout=6)
    con._create_connection = lambda addr, *args: socket.create_connection((str(ip), addr[1]), 6)
    try:
        con.request("GET", (u.path or "/") + ("?" + u.query if u.query else ""),
                    headers={"User-Agent": "Mozilla/5.0", "Accept-Encoding": "identity"})
        res = con.getresponse()
        if res.status in (301, 302, 303, 307, 308):
            return verificar(urljoin(url, res.getheader("Location")), saltos + 1)
        if res.status in (404, 410, 500, 502, 503, 504):
            return False
        if res.status != 200:
            return None
        dados = res.read(1024)
        if dados.lstrip().startswith(b"#EXTM3U"):
            lista = (dados + res.read(65536)).decode(errors="replace")
            itens = [l.strip() for l in lista.splitlines() if l.strip() and not l.startswith("#")]
            if itens and "#EXT-X-STREAM-INF" in lista:
                # Uma variante quebrada não derruba as outras resoluções.
                ok = verificar(urljoin(url, itens[0]), saltos + 1)
                if ok is False and len(itens) > 1:
                    return verificar(urljoin(url, itens[-1]), saltos + 1)
                return ok
            if itens and "#EXTINF" in lista:
                # Evita o primeiro segmento, que pode já ter saído da janela ao vivo.
                return verificar(urljoin(url, itens[len(itens) // 2]), saltos + 1)
            return None
        if dados and (dados.startswith(b"G") or dados[4:8] in (b"ftyp", b"styp", b"moof")
                      or res.getheader("Content-Type", "").startswith("video/")):
            return True
    finally:
        con.close()


def testar(url):
    try:
        return verificar(url)
    except (OSError, ValueError, http.client.HTTPException):
        return None


def main():
    urls = sorted(fontes())
    with ThreadPoolExecutor(12) as pool:
        estados = dict(zip(urls, pool.map(testar, urls)))
        repetir = [url for url, ok in estados.items() if ok is False]
        if repetir:
            time.sleep(10)
            estados.update(zip(repetir, pool.map(testar, repetir)))
    agora = int(time.time() * 1000)
    anteriores = json.loads(REPORT.read_text())["fora"] if REPORT.exists() else {}
    fora = {}
    for url, ok in estados.items():
        chave = hashlib.sha256(url.encode()).hexdigest()
        if ok is False:
            fora[chave] = agora
        elif ok is None and anteriores.get(chave, 0) > agora - 7200000:
            fora[chave] = anteriores[chave]
    print(len(urls), "fontes,", sum(v is True for v in estados.values()), "com mídia,", len(fora), "fora")
    REPORT.write_text(json.dumps({"em": agora, "fora": fora}, sort_keys=True))


if __name__ == "__main__":
    main()
