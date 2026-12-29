' A cena junta tudo: liga os eventos, decide que tela aparece e reparte as teclas do controle.

sub init()
    m.site = "https://feijoiptv.lovable.app"
    m.n = {}
    juntar(m.top)
    a = CreateObject("roHttpAgent")
    a.setCertificatesFile("common:/certs/ca-bundle.crt")
    a.initClientCertificates()
    m.top.setHttpAgent(a)
    m.top.backgroundColor = "0x08090EFF"
    m.top.backgroundUri = ""

    m.tela = "intro"
    m.veioDe = "guia"
    m.pedidos = {}
    m.epg = {}
    m.pontos = {}
    m.conhecidos = ParseJson(ReadAsciiFile("pkg:/dados/formatos.json"))
    m.grupos = []
    m.fila = []
    m.achados = []
    m.atual = invalid
    m.foco = invalid
    m.grupo = invalid
    m.estado = "parado"
    m.impedido = ""
    m.passo = ""
    m.quem = ""
    m.adiado = ""
    m.aoResponder = ""
    m.online = false
    m.economia = false
    m.pulsando = false
    m.conferindo = false
    m.montando = false
    m.refazer = false
    m.pronto = false
    m.passouIntro = false
    m.esperando = false
    m.jaTocou = false
    m.tentativa = 0
    m.formatos = ["hls"]
    m.altura = 0
    m.bytes = 0
    m.segundos = 0
    m.travadas = 0
    m.compasso = 0
    m.chave = lerMemoria("chave", "")
    m.favoritos = lerLista("favoritos")
    m.recentes = lerLista("recentes")

    n = m.n
    n.lateral.observeField("itemFocused", "aoFocarLateral")
    n.lateral.observeField("itemSelected", "aoEscolherLateral")
    n.grade.observeField("itemFocused", "aoFocarGrade")
    n.grade.observeField("itemSelected", "aoEscolherGrade")
    n.bGrade.observeField("itemSelected", "aoEscolherAchado")
    n.bTeclado.observeField("texto", "aoBuscar")
    n.aTeclado.observeField("texto", "aoDigitar")
    n.aTeclado.observeField("seguir", "aoSeguir")
    n.video.observeField("state", "aoMudarVideo")
    n.video.observeField("downloadedSegment", "aoBaixarParte")
    n.video.observeField("availableAudioTracks", "aoVerAudios")
    n.audio.observeField("state", "aoMudarAudio")
    for each id in ["dLogo", "sLogo", "oLogo"]
        n[id].observeField("loadStatus", "aoCarregarLogo")
    end for
    for each t in [["tIntro", "aoPassarIntro"], ["tLimite", "terminarEspera"], ["tRelogio", "aoSegundo"], ["tPulso", "pulsarNoTempo"], ["tEpg", "pedirEpg"], ["tFoco", "aoAssentar"], ["tOsd", "esconderOsd"], ["tAviso", "esconderAviso"], ["tVigia", "falhou"], ["tDenovo", "abrirSinal"], ["tPasso", "tirarIntro"]]
        n[t[0]].observeField("fire", t[1])
    end for

    montarBarras()
    n.entra.control = "start"
    n.tIntro.control = "start"
    n.tLimite.control = "start"
    lerCatalogo()
    pedirCatalogo()
    pedirEpg()
    m.top.setFocus(true)
end sub

' Guarda em m.n todo nó que tem nome
sub juntar(no as object)
    for i = 0 to no.getChildCount() - 1
        f = no.getChild(i)
        if f.id <> "" then m.n[f.id] = f
        if f.subtype() <> "Teclado" then juntar(f)
    end for
end sub

' ---------- partida ----------
sub aoPassarIntro()
    m.passouIntro = true
    seguirDaIntro()
end sub

sub terminarEspera()
    m.pronto = true
    seguirDaIntro()
end sub

sub seguirDaIntro()
    if m.tela <> "intro" or not m.pronto or not m.passouIntro then return
    m.n.tLimite.control = "stop"
    m.n.sai.control = "start"
    m.n.tPasso.control = "start"
    m.n.tRelogio.control = "start"
    m.n.tEpg.control = "start"
    ' sem internet, quem já ativou entra; o banco confere assim que voltar
    if m.chave <> "" and m.impedido = "" then entrar() else abrirAtivacao()
    m.top.signalBeacon("AppLaunchComplete")
end sub

sub tirarIntro()
    m.n.intro.visible = false
end sub

sub entrar()
    m.n.tPulso.control = "start"
    mostrarTela("guia")
    montarLateral()
    m.n.grade.setFocus(true)
    aoFocarGrade()
    pulsar(true)
    if m.adiado <> "" then
        id = m.adiado
        m.adiado = ""
        abrirCanal(id)
    end if
end sub

sub mostrarTela(t as string)
    m.tela = t
    m.n.guia.visible = t = "guia"
    m.n.busca.visible = t = "busca"
    m.n.ativar.visible = t = "ativar"
    if t = "guia" then aoSegundo()
    arrumarMini()
    m.n.espera.visible = t = "cinema" and m.estado = "carregando"
end sub

sub aoSegundo()
    if m.estado = "tocando" then m.segundos = m.segundos + 1
    d = CreateObject("roDateTime")
    d.toLocalTime()
    m.n.relogio.text = hhmm(d)
    if m.n.osd.visible and m.atual <> invalid and m.atual.tipo = "filme" then mostrarTextosOsd()
    dancar()
end sub

' ---------- abrir por fora: busca da Roku ou aplicativo do celular ----------
sub aoAbrir()
    if m.tela = "intro" or m.tela = "ativar" then
        m.adiado = m.top.abrir
    else
        abrirCanal(m.top.abrir)
    end if
end sub

sub abrirCanal(id as string)
    c = m.porId[id]
    if c = invalid then return
    m.fila = [c]
    for each g in m.grupos
        if g.tipo = c.tipo and g.cat = c.cat then m.fila = g.itens
    end for
    assistir(c)
end sub

' ---------- diálogos ----------
sub dialogo(titulo as string, textos as object, botoes as object, ao as string)
    d = CreateObject("roSGNode", "StandardMessageDialog")
    cores = CreateObject("roSGNode", "RSGPalette")
    cores.colors = {
        DialogBackgroundColor: "0x141722FF", DialogItemColor: "0xF6B94AFF", DialogTextColor: "0xF5F4F1FF",
        DialogFocusColor: "0xF6B94AFF", DialogFocusItemColor: "0x1C1303FF", DialogSecondaryTextColor: "0xA9ADBAFF",
        DialogSecondaryItemColor: "0x252A3AFF", DialogInputFieldColor: "0x252A3AFF", DialogKeyboardColor: "0x252A3AFF", DialogFootprintColor: "0x252A3AFF"
    }
    d.palette = cores
    d.title = titulo
    d.message = textos
    d.buttons = botoes
    m.aoResponder = ao
    d.observeField("buttonSelected", "aoBotao")
    d.observeField("wasClosed", "aoFechar")
    m.escolha = -1
    m.caixa = d
    m.top.dialog = d
end sub

sub aoBotao(e as object)
    m.escolha = e.getData()
    m.top.dialog.close = true
end sub

sub aoFechar(e as object)
    if not e.getRoSGNode().isSameNode(m.caixa) then return
    ao = m.aoResponder
    i = m.escolha
    m.aoResponder = ""
    if ao = "aoSair" then
        if i = 0 then
            parar()
            m.top.sair = true
        end if
    else if ao = "aoFalhar" then
        if i < 0 then i = 2
        aoFalhar(i)
    end if
end sub

sub perguntarSaida()
    texto = "O aplicativo continua ativado nesta TV."
    if m.chave = "" then texto = "Você pode digitar o código quando voltar."
    dialogo("Sair do FeijoFlix?", [texto], ["Sair", "Ficar"], "aoSair")
end sub

' ---------- controle remoto ----------
function onKeyEvent(k as string, apertou as boolean) as boolean
    if not apertou then return false
    if m.tela = "guia" then return teclaGuia(k)
    if m.tela = "busca" then return teclaBusca(k)
    if m.tela = "cinema" then return teclaCinema(k)
    if m.tela = "ativar" then return teclaAtivar(k)
    return k = "back" and m.tela = "intro"
end function
