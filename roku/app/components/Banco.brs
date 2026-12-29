' Conversa com o mesmo banco do site. A chave é pública: quem protege os dados são as funções tv_*.

sub rpc(nome as string, corpo as object, ao as string, espera as integer)
    p = CreateObject("roSGNode", "Pedido")
    p.id = nome
    p.url = "https://borugdtkzjqhtojbauqo.supabase.co/rest/v1/rpc/" + nome
    p.chave = "sb_publishable_9auUUosxkM7qWLlRGDXMRA_uxsReo7W"
    p.corpo = FormatJson(corpo)
    p.espera = espera
    p.observeField("resposta", ao)
    m.pedidos[nome] = p
    p.control = "RUN"
end sub

' Devolve a resposta já lida, ou invalid se o banco não respondeu direito.
function lerResposta(e as object) as dynamic
    p = e.getRoSGNode()
    if p.codigo < 200 or p.codigo > 299 then return invalid
    return ParseJson(p.resposta)
end function

function ficha() as object
    d = CreateObject("roDeviceInfo")
    v = d.getOSVersion()
    tela = d.getVideoMode()
    return {
        tipo: "TV",
        sistema: "Roku OS " + v.major + "." + v.minor,
        navegador: "Aplicativo Roku",
        tela: tela,
        idioma: d.getCurrentLocale(),
        fuso: d.getTimeZone(),
        rede: d.getConnectionType()
    }
end function

function aparelho() as string
    id = lerMemoria("aparelho", "")
    if id = "" then
        id = "ap-" + lcase(CreateObject("roDeviceInfo").getRandomUUID())
        gravarMemoria("aparelho", id)
    end if
    return id
end function

' ---------- catálogo ----------
sub lerCatalogo()
    texto = ""
    m.versao = lerMemoria("versao", "0")
    if m.versao <> "0" then texto = ReadAsciiFile("cachefs:/catalogo.json")
    db = invalid
    if texto <> "" then db = ParseJson(texto)
    if db = invalid or db.canais = invalid then
        m.versao = "0"
        db = ParseJson(ReadAsciiFile("pkg:/dados/catalogo.json"))
    end if
    usarCatalogo(db)
end sub

sub usarCatalogo(db as object)
    m.categorias = db.categorias
    m.canais = []
    m.porId = {}
    for each c in db.canais
        serve = c.tipo = "tv" or c.tipo = "radio" or c.tipo = "filme"
        if serve and not (c.oculto <> invalid and c.oculto) and temTexto(c.url) then
            if c.regiao = invalid then c.regiao = ""
            m.canais.push(c)
            m.porId[c.id] = c
        end if
    end for
end sub

sub pedirCatalogo()
    v = "0"
    if m.versao <> invalid then v = m.versao
    ' a versão passa de 32 bits: vai como texto e o banco converte
    rpc("tv_catalogo", { p_versao: v }, "aoCatalogo", 12000)
end sub

sub aoCatalogo(e as object)
    r = lerResposta(e)
    if r <> invalid and r.versao <> invalid then
        m.online = true
        if r.dados <> invalid and r.dados.canais <> invalid then
            m.versao = r.versao.toStr()
            WriteAsciiFile("cachefs:/catalogo.json", FormatJson(r.dados))
            gravarMemoria("versao", m.versao)
            usarCatalogo(r.dados)
            if m.tela <> "intro" then montarLateral()
        else if r.versao = 0 and m.versao <> "0" then
            gravarMemoria("versao", "")
            lerCatalogo()
            if m.tela <> "intro" then montarLateral()
        end if
    end if
    if m.tela = "intro" then
        if m.online and m.chave <> "" then pulsar(true) else terminarEspera()
    end if
end sub

' ---------- sinal de vida ----------
sub pulsar(comFicha as boolean)
    if m.chave = "" or m.pulsando then return
    m.pulsando = true
    d = { canal: "", nome: "", estado: m.estado, altura: m.altura, kbps: 0, bytes: int(m.bytes), segundos: m.segundos, travadas: m.travadas }
    if m.atual <> invalid then
        d.canal = m.atual.id
        d.nome = m.atual.nome
    end if
    if m.estado = "tocando" and m.segundos > 0 then d.kbps = int(m.bytes * 8 / 1000 / m.segundos)
    if comFicha then d.info = ficha()
    m.enviado = d
    rpc("tv_pulso", { p_aparelho: aparelho(), p_chave: m.chave, p_d: d }, "aoPulso", 10000)
end sub

sub aoPulso(e as object)
    m.pulsando = false
    r = lerResposta(e)
    if r <> invalid then
        ' só desconta o que chegou; sem internet, a conta continua somando
        m.bytes = m.bytes - m.enviado.bytes
        m.segundos = m.segundos - m.enviado.segundos
        m.travadas = m.travadas - m.enviado.travadas
        if r.valido <> invalid and not r.valido then
            motivo = "bloqueado"
            if temTexto(r.motivo) then motivo = r.motivo
            m.impedido = motivo
            if motivo = "removido" or motivo = "outro" then esquecerChave()
        else
            m.impedido = ""
            if temTexto(r.recado) then avisar(r.recado)
            m.economia = r.economia <> invalid and r.economia
            if r.catalogo <> invalid and r.catalogo.toStr() <> m.versao then pedirCatalogo()
        end if
    end if
    if m.tela = "intro" then
        terminarEspera()
    else if m.impedido <> "" and m.tela <> "ativar" then
        parar()
        abrirAtivacao()
    end if
end sub

sub esquecerChave()
    m.chave = ""
    gravarMemoria("chave", "")
end sub

sub pulsarNoTempo()
    pulsar(false)
end sub

' ---------- guia de programação ----------
sub pedirEpg()
    p = CreateObject("roSGNode", "Pedido")
    p.url = m.site + "/epg"
    p.espera = 25000
    p.observeField("resposta", "aoEpg")
    m.pedidos.epg = p
    p.control = "RUN"
end sub

sub aoEpg(e as object)
    r = lerResposta(e)
    if r = invalid or r.canais = invalid then return
    m.epg = r.canais
    if m.tela = "guia" then mostrarDestaque()
end sub

' O que está no ar e o que vem depois
function noAr(id as string) as object
    r = { agora: invalid, depois: invalid, parte: 0 }
    l = m.epg[id]
    if l = invalid then return r
    t = CreateObject("roDateTime").asSeconds()
    for each p in l
        de = p.inicio / 1000
        ate = p.fim / 1000
        if de <= t and ate > t then
            r.agora = p
            r.parte = (t - de) / (ate - de)
        else if de > t and r.depois = invalid then
            r.depois = p
        end if
    end for
    return r
end function
