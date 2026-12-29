' Pequenas ferramentas: memória do aparelho, cores e textos.

function lerMemoria(k as string, padrao as string) as string
    s = CreateObject("roRegistrySection", "feijoflix")
    if s.exists(k) then return s.read(k)
    return padrao
end function

sub gravarMemoria(k as string, v as string)
    s = CreateObject("roRegistrySection", "feijoflix")
    if v = "" then s.delete(k) else s.write(k, v)
    s.flush()
end sub

function lerLista(k as string) as object
    l = ParseJson(lerMemoria(k, "[]"))
    if type(l) = "roArray" then return l
    return []
end function

function tem(l as object, id as string) as boolean
    for each x in l
        if x = id then return true
    end for
    return false
end function

function canaisDaCor(h as string) as object
    return [val(mid(h, 2, 2), 16), val(mid(h, 4, 2), 16), val(mid(h, 6, 2), 16)]
end function

function doisHex(n as integer) as string
    s = StrI(n, 16)
    if len(s) < 2 then s = "0" + s
    return right(s, 2)
end function

' k = 1 é a primeira cor, k = 0 é a segunda
function misturar(a as string, b as string, k as float) as string
    x = canaisDaCor(a)
    y = canaisDaCor(b)
    r = "#"
    for i = 0 to 2
        r = r + doisHex(int(x[i] * k + y[i] * (1 - k) + 0.5))
    end for
    return r
end function

function corRoku(h as string) as string
    return "0x" + mid(h, 2, 6) + "FF"
end function

function corValida(v as dynamic) as boolean
    if type(v) <> "String" and type(v) <> "roString" then return false
    return len(v) = 7 and left(v, 1) = "#"
end function

' As mesmas regras de cor do site: fundo do logotipo e tom do destaque.
function pintarCanal(c as object) as object
    tons = ["#1d2436", "#12302f", "#331a33", "#1a2550", "#17303f"]
    numero = 0
    if c.numero <> invalid then numero = c.numero
    if corValida(c.tom) then
        tom = c.tom
    else if corValida(c.cor) then
        tom = c.cor
    else
        tom = tons[numero mod 5]
    end if
    if corValida(c.cor) then
        cor = c.cor
    else if c.tipo = "filme" then
        cor = "#171c29"
    else if temTexto(c.logo) then
        cor = "#eef0f4"
        if c.escuro <> invalid and c.escuro then cor = "#23283a"
    else
        cor = tom
    end if
    p = canaisDaCor(cor)
    if c.cheia <> invalid and c.cheia then
        fundo = cor
    else if p[0] + p[1] + p[2] > 460 then
        fundo = "#eef0f4"
    else
        fundo = misturar(cor, "#171c29", 0.5)
    end if
    ' o texto do destaque é branco: um tom claro demais escurece
    t = canaisDaCor(tom)
    if t[0] + t[1] + t[2] > 330 then tom = misturar(tom, "#0b0e16", 0.45)
    f = canaisDaCor(fundo)
    tinta = "0xFFFFFFFF"
    if f[0] + f[1] + f[2] > 460 then tinta = "0x171C29FF"
    return { tinta: tinta, fundo: corRoku(fundo), tom: corRoku(misturar(tom, "#0b0e16", 0.8)) }
end function

function temTexto(v as dynamic) as boolean
    if v = invalid then return false
    if type(v) <> "String" and type(v) <> "roString" then return false
    return v <> ""
end function

' "/img/..." e "/som/..." moram no site
function noSite(u as dynamic) as string
    if not temTexto(u) then return ""
    if left(u, 1) = "/" then return m.site + u
    return u
end function

function sigla(nome as string) as string
    comuns = " tv rádio radio web fm am canal rede hd da de do das dos e "
    p = []
    for each x in nome.split(" ")
        if x <> "" and x <> "-" and instr(1, comuns, " " + lcase(x) + " ") = 0 then p.push(x)
    end for
    if p.count() = 0 then return left(nome, 6)
    if len(p[0]) <= 3 or (p.count() = 1 and len(p[0]) <= 7) then return p[0]
    if p.count() = 1 then return ucase(left(p[0], 1))
    return ucase(left(p[0], 1)) + ucase(left(p[1], 1))
end function

' Minúsculas e sem acento, para a busca
function semAcento(s as string) as string
    if m.acentos = invalid then
        m.acentos = {}
        m.acentos.setModeCaseSensitive()
        pares = ["aáàâãäÁÀÂÃÄ", "eéèêëÉÈÊË", "iíìîïÍÌÎÏ", "oóòôõöÓÒÔÕÖ", "uúùûüÚÙÛÜ", "cçÇ", "nñÑ"]
        for each par in pares
            for i = 2 to len(par)
                m.acentos[mid(par, i, 1)] = left(par, 1)
            end for
        end for
    end if
    r = ""
    for i = 1 to len(s)
        c = mid(s, i, 1)
        if asc(c) > 127 then
            t = m.acentos[c]
            if t <> invalid then c = t
        end if
        r = r + c
    end for
    return lcase(r)
end function

function horaDe(ms as dynamic) as string
    d = CreateObject("roDateTime")
    d.fromSeconds(int(ms / 1000))
    d.toLocalTime()
    return hhmm(d)
end function

function hhmm(d as object) as string
    h = d.getHours().toStr()
    n = d.getMinutes().toStr()
    if len(h) < 2 then h = "0" + h
    if len(n) < 2 then n = "0" + n
    return h + ":" + n
end function

function relogioDe(s as dynamic) as string
    t = int(s)
    seg = (t mod 60).toStr()
    if len(seg) < 2 then seg = "0" + seg
    mi = int(t / 60) mod 60
    ho = int(t / 3600)
    if ho = 0 then return mi.toStr() + ":" + seg
    mm = mi.toStr()
    if len(mm) < 2 then mm = "0" + mm
    return ho.toStr() + ":" + mm + ":" + seg
end function

sub avisar(t as string)
    l = m.n.avisoTexto
    l.width = 0
    l.text = t
    w = l.boundingRect().width
    m.n.avisoFundo.width = w + 72
    m.n.aviso.translation = [int((1920 - w - 72) / 2), 940]
    m.n.aviso.visible = true
    m.n.tAviso.control = "stop"
    m.n.tAviso.control = "start"
end sub

sub esconderAviso()
    m.n.aviso.visible = false
end sub
