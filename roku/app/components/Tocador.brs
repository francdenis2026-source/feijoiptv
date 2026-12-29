' Vídeo e rádio: abrir, trocar, pausar, avisos de erro e as informações por cima da imagem.

sub assistir(c as object)
    if m.tela <> "cinema" then m.veioDe = m.tela
    if not tocaAgora(c.id) or m.estado = "erro" or m.estado = "parado" then tocar(c)
    mostrarTela("cinema")
    focarCinema()
    mostrarOsd()
end sub

' O menu * da Roku (legenda e áudio) só abre com o foco no próprio vídeo.
sub focarCinema()
    if m.atual <> invalid and m.atual.tipo <> "radio" then m.n.video.setFocus(true) else m.n.cinema.setFocus(true)
end sub

sub tocar(c as object)
    parar()
    m.atual = c
    m.tentativa = 0
    m.formatos = formatosDe(c)
    lembrar(c)
    abrirSinal()
    atualizarCartoes()
    pulsar(false)
end sub

' Uma rádio nova, cadastrada no painel, não diz o formato: tenta os três que a Roku toca.
function formatosDe(c as object) as object
    u = lcase(c.url)
    if c.tipo = "filme" then return ["mp4"]
    if instr(1, u, ".m3u8") > 0 then return ["hls"]
    if c.tipo = "tv" then
        if instr(1, u, ".mpd") > 0 then return ["dash"]
        if instr(1, u, ".mp4") > 0 then return ["mp4"]
        return ["hls"]
    end if
    f = ""
    if m.conhecidos[c.url] <> invalid then
        f = m.conhecidos[c.url]
    else if instr(1, u, ".aac") > 0 then
        f = "aac"
    end if
    if f = "hls" then return ["hls"]
    if f = "aac" then return ["es.aac-adts", "aac", "mp3"]
    return ["mp3", "es.aac-adts", "hls"]
end function

sub abrirSinal()
    m.esperando = false
    c = m.atual
    if c = invalid then return
    n = CreateObject("roSGNode", "ContentNode")
    n.url = noSite(c.url)
    n.title = c.nome
    n.streamFormat = m.formatos[m.tentativa mod m.formatos.count()]
    if c.tipo <> "filme" then n.live = true
    if m.economia then n.maxBandwidth = 1500
    dizer("carregando")
    m.n.tVigia.control = "stop"
    m.n.tVigia.control = "start"
    if c.tipo = "radio" then
        m.n.audio.content = n
        m.n.audio.control = "play"
    else
        ponto = m.pontos[c.id]
        if c.tipo = "filme" and ponto <> invalid and ponto > 30 then n.playStart = ponto
        m.n.video.content = n
        m.n.video.control = "play"
    end if
    arrumarCinema()
end sub

sub lembrar(c as object)
    l = [c.id]
    for each id in m.recentes
        if id <> c.id and l.count() < 12 then l.push(id)
    end for
    m.recentes = l
    gravarMemoria("recentes", FormatJson(l))
    m.refazer = true
end sub

sub parar()
    m.esperando = false
    if m.atual <> invalid and m.atual.tipo = "filme" then m.pontos[m.atual.id] = int(m.n.video.position)
    m.n.tVigia.control = "stop"
    m.n.tDenovo.control = "stop"
    m.atual = invalid
    m.altura = 0
    m.n.video.control = "stop"
    m.n.audio.control = "stop"
    m.n.barras.visible = false
    dizer("parado")
end sub

sub dizer(e as string)
    m.estado = e
    m.n.espera.visible = e = "carregando" and m.tela = "cinema"
    if m.n.osd.visible then mostrarTextosOsd()
end sub

sub aoMudarVideo()
    if m.atual <> invalid and m.atual.tipo <> "radio" then reagir(m.n.video.state)
end sub

sub aoMudarAudio()
    if m.atual <> invalid and m.atual.tipo = "radio" then reagir(m.n.audio.state)
end sub

sub reagir(e as string)
    if e = "playing" then
        m.n.tVigia.control = "stop"
        dizer("tocando")
        m.jaTocou = true
        m.n.barras.visible = m.atual.tipo = "radio"
    else if e = "paused" then
        dizer("pausado")
        m.n.barras.visible = false
    else if e = "buffering" then
        if m.estado = "tocando" then m.travadas = m.travadas + 1
        dizer("carregando")
        m.n.tVigia.control = "stop"
        m.n.tVigia.control = "start"
    else if e = "error" then
        falhou()
    else if e = "finished" then
        if m.atual.tipo = "filme" then
            m.pontos.delete(m.atual.id)
            m.n.video.seek = 0
            parar()
            if m.tela = "cinema" then sairDoCinema()
        else
            falhou()
        end if
    end if
end sub

sub falhou()
    if m.atual = invalid or m.estado = "erro" then return
    m.n.tVigia.control = "stop"
    vezes = m.formatos.count()
    if vezes < 2 then vezes = 2
    if m.tentativa + 1 < vezes then
        if m.esperando then return
        m.esperando = true
        m.tentativa = m.tentativa + 1
        dizer("carregando")
        m.n.video.control = "stop"
        m.n.audio.control = "stop"
        m.n.tDenovo.control = "stop"
        m.n.tDenovo.control = "start"
        return
    end if
    m.n.video.control = "stop"
    m.n.audio.control = "stop"
    dizer("erro")
    if m.tela <> "cinema" then
        avisar(m.atual.nome + " não respondeu.")
        parar()
        atualizarCartoes()
        arrumarMini()
        return
    end if
    texto = "Pode ser uma pausa da emissora."
    if m.atual.geo <> invalid and m.atual.geo then texto = "Este sinal só abre no Brasil."
    dialogo(m.atual.nome + " está fora do ar", [texto], ["Próximo canal", "Tentar de novo", "Voltar ao guia"], "aoFalhar")
end sub

sub aoFalhar(i as integer)
    if m.atual = invalid then return
    if i = 0 then
        vizinho(1)
    else if i = 1 then
        c = m.atual
        tocar(c)
        focarCinema()
        mostrarOsd()
    else
        parar()
        sairDoCinema()
    end if
end sub

sub vizinho(d as integer)
    q = m.fila.count()
    if q = 0 or m.atual = invalid then return
    onde = 0
    for i = 0 to q - 1
        if m.fila[i].id = m.atual.id then onde = i
    end for
    tocar(m.fila[(onde + d + q) mod q])
    focarCinema()
    mostrarOsd()
end sub

sub alternar()
    if m.atual = invalid then return
    alvo = m.n.video
    if m.atual.tipo = "radio" then alvo = m.n.audio
    if m.estado = "pausado" then
        ' ao vivo, voltar da pausa abre o sinal de novo, no momento atual
        if m.atual.tipo = "filme" then alvo.control = "resume" else abrirSinal()
    else if m.estado = "tocando" then
        alvo.control = "pause"
    end if
end sub

sub saltar(s as integer)
    v = m.n.video
    p = v.position + s
    if p < 0 then p = 0
    if v.duration > 0 and p > v.duration - 5 then p = v.duration - 5
    v.seek = p
    mostrarOsd()
end sub

' ---------- medidas para o painel ----------
sub aoBaixarParte()
    p = m.n.video.downloadedSegment
    if p = invalid then return
    if p.segSize <> invalid then m.bytes = m.bytes + p.segSize
    if p.height <> invalid and p.height > 0 then m.altura = p.height
end sub

' Áudio em português, quando o canal tem mais de um
sub aoVerAudios()
    v = m.n.video
    if v.availableAudioTracks = invalid or v.availableAudioTracks.count() < 2 then return
    for each a in v.availableAudioTracks
        if a.language <> invalid and left(lcase(a.language), 2) = "po" or a.language <> invalid and left(lcase(a.language), 2) = "pt" then
            if v.audioTrack <> a.track then v.audioTrack = a.track
            return
        end if
    end for
end sub

' ---------- a tela ----------
sub arrumarCinema()
    c = m.atual
    if c = invalid then return
    n = m.n
    radio = c.tipo = "radio"
    n.somTela.visible = radio
    n.video.visible = not radio
    n.espera.translation = [910, 490]
    if radio then n.espera.translation = [910, 660]
    cores = pintarCanal(c)
    logo = noSite(c.logo)
    letras = sigla(c.nome)
    for each x in [["sCartao", "sLogo", "sSigla"], ["oCartao", "oLogo", "oSigla"]]
        n[x[0]].blendColor = cores.fundo
        n[x[1]].uri = logo
        n[x[2]].text = letras
        n[x[2]].color = cores.tinta
        n[x[2]].visible = logo = "" or n[x[1]].loadStatus = "failed"
    end for
end sub

sub aoCarregarLogo(e as object)
    par = { dLogo: "dSigla", sLogo: "sSigla", oLogo: "oSigla" }
    p = e.getRoSGNode()
    m.n[par[p.id]].visible = p.uri = "" or p.loadStatus = "failed"
end sub

' No guia, o vídeo continua no lugar do logotipo do destaque
sub arrumarMini()
    n = m.n
    toca = m.atual <> invalid and m.atual.tipo <> "radio"
    if m.tela = "cinema" then
        n.cinema.translation = [0, 0]
        n.cFundo.width = 1920
        n.cFundo.height = 1080
        n.video.width = 1920
        n.video.height = 1080
        n.cinema.visible = true
        n.miniFaixa.visible = false
    else if m.tela = "guia" and toca then
        n.cinema.translation = [1346, 150]
        n.cFundo.width = 462
        n.cFundo.height = 260
        n.video.width = 462
        n.video.height = 260
        n.osd.visible = false
        n.espera.visible = false
        n.cinema.visible = true
        ' o destaque fala de outro canal: a faixa diz o que está passando
        n.miniNome.text = "Tocando: " + m.atual.nome
        n.miniFaixa.visible = m.foco <> invalid and m.foco.id <> m.atual.id
    else
        n.cinema.visible = false
    end if
end sub

sub mostrarOsd()
    m.n.osd.visible = true
    mostrarTextosOsd()
    m.n.tOsd.control = "stop"
    m.n.tOsd.control = "start"
end sub

sub esconderOsd()
    if m.estado = "pausado" then return
    m.n.osd.visible = false
end sub

sub mostrarTextosOsd()
    c = m.atual
    if c = invalid then return
    n = m.n
    n.oNome.text = c.nome
    s = subtitulo(c)
    if s <> "" then s = " · " + s
    n.oSub.text = nomeDaCategoria(c) + s
    p = noAr(c.id)
    if m.estado = "carregando" then
        n.oAgora.text = "Abrindo…"
        if m.tentativa > 0 then n.oAgora.text = "Abrindo de novo…"
    else if m.estado = "pausado" then
        n.oAgora.text = "Pausado"
    else if p.agora <> invalid then
        n.oAgora.text = "Agora: " + p.agora.titulo + " (até " + horaDe(p.agora.fim) + ")"
    else
        n.oAgora.text = "Ao vivo"
        if c.tipo = "filme" then n.oAgora.text = ""
    end if
    filme = c.tipo = "filme"
    n.oDica.text = "Setas para cima e para baixo trocam de canal"
    if c.tipo = "radio" then n.oDica.text = "Setas para cima e para baixo trocam de rádio"
    if filme then n.oDica.text = "Setas para os lados avançam e voltam"
    temBarra = filme and n.video.duration > 0
    n.oTrilho.visible = temBarra
    n.oBarra.visible = temBarra
    n.oTempo.visible = temBarra
    if temBarra then
        n.oBarra.width = 1728 * n.video.position / n.video.duration
        n.oTempo.text = relogioDe(n.video.position) + " / " + relogioDe(n.video.duration)
    end if
end sub

sub montarBarras()
    for i = 0 to 27
        r = m.n.barras.createChild("Rectangle")
        r.width = 12
        r.height = 12
        r.color = "0xF6B94AFF"
        r.translation = [i * 20.2, 110]
    end for
    m.n.barras.visible = false
end sub

' Sem acesso ao som na Roku, as barras seguem um ritmo próprio
sub dancar()
    if not m.n.barras.visible or m.tela <> "cinema" then return
    m.compasso = m.compasso + 1
    for i = 0 to 27
        r = m.n.barras.getChild(i)
        h = 14 + int(46 * (1 + sin(m.compasso * 0.55 + i * 0.5)) * (0.45 + rnd(0) * 0.55))
        r.height = h
        r.translation = [i * 20.2, 122 - h]
    end for
end sub

sub sairDoCinema()
    n = m.n
    n.osd.visible = false
    volta = "guia"
    if m.veioDe = "busca" then volta = "busca"
    mostrarTela(volta)
    if volta = "busca" then
        n.bGrade.setFocus(true)
        return
    end if
    if m.atual <> invalid then
        m.foco = m.atual
        mostrarGrupoDe(m.atual)
    end if
    ' a grade para no canal que está tocando, mesmo depois de trocar com as setas
    if m.foco <> invalid and m.grupo <> invalid then
        for i = 0 to m.grupo.itens.count() - 1
            if m.grupo.itens[i].id = m.foco.id then n.grade.jumpToItem = i
        end for
    end if
    n.grade.setFocus(true)
    mostrarDestaque()
end sub

function teclaCinema(k as string) as boolean
    if m.atual = invalid then return false
    filme = m.atual.tipo = "filme"
    if k = "back" then
        if m.n.osd.visible and m.estado = "tocando" and not filme then
            m.n.osd.visible = false
        else
            sairDoCinema()
        end if
    else if k = "up" then
        vizinho(1)
    else if k = "down" then
        vizinho(-1)
    else if k = "OK" then
        if filme or m.estado = "pausado" then
            alternar()
            mostrarOsd()
        else if m.n.osd.visible then
            m.n.osd.visible = false
        else
            mostrarOsd()
        end if
    else if k = "play" then
        alternar()
        mostrarOsd()
    else if filme and k = "right" then
        saltar(15)
    else if filme and (k = "left" or k = "replay") then
        saltar(-15)
    else if filme and k = "fastforward" then
        saltar(60)
    else if filme and k = "rewind" then
        saltar(-60)
    else if k = "options" then
        return false ' a Roku abre o menu dela, com legenda e áudio
    else
        mostrarOsd()
    end if
    return true
end function
