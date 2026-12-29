sub init()
    for each id in ["fundo", "sigla", "logo", "anel", "nome", "apoio", "amado"]
        m[id] = m.top.findNode(id)
    end for
    m.logo.observeField("loadStatus", "carregou")
end sub

sub medir()
    ' 8 de folga em volta para o anel de foco, que a grade cortaria
    w = m.top.width - 16
    h = m.top.height - 92
    if w <= 0 or h <= 0 then return
    m.fundo.translation = [8, 8]
    m.fundo.width = w
    m.fundo.height = h
    m.sigla.width = w - 24
    m.sigla.height = h
    m.sigla.translation = [20, 8]
    m.anel.width = w + 16
    m.anel.height = h + 16
    m.nome.width = w - 34
    m.nome.translation = [8, h + 24]
    m.apoio.width = w - 34
    m.apoio.translation = [8, h + 56]
    m.amado.translation = [w - 20, h + 26]
    arrumarLogo()
end sub

sub arrumarLogo()
    c = m.top.itemContent
    if c = invalid or m.fundo.width <= 0 then return
    w = m.fundo.width
    h = m.fundo.height
    if c.filme then
        folgaX = 0
        folgaY = 0
        m.logo.loadDisplayMode = "scaleToZoom"
    else
        folgaX = w * 0.15
        folgaY = h * 0.2
        m.logo.loadDisplayMode = "scaleToFit"
    end if
    m.logo.width = w - folgaX * 2
    m.logo.height = h - folgaY * 2
    m.logo.loadWidth = m.logo.width
    m.logo.loadHeight = m.logo.height
    m.logo.translation = [8 + folgaX, 8 + folgaY]
end sub

sub mostrar()
    c = m.top.itemContent
    if c = invalid then return
    m.fundo.blendColor = c.fundo
    m.nome.text = c.title
    m.apoio.text = c.apoio
    if c.tocando then
        m.apoio.text = "Tocando agora"
        m.apoio.color = "0x4CD07DFF"
    else
        m.apoio.color = "0xA9ADBAFF"
    end if
    m.amado.visible = c.amado
    m.sigla.text = c.sigla
    m.sigla.color = c.tinta
    if c.filme then m.sigla.font.size = 23 else m.sigla.font.size = 54
    arrumarLogo()
    if m.logo.uri <> c.logo then m.logo.uri = c.logo
    carregou()
    focar()
end sub

sub carregou()
    m.sigla.visible = m.logo.uri = "" or m.logo.loadStatus = "failed"
end sub

sub focar()
    m.anel.visible = m.top.gridHasFocus and m.top.focusPercent > 0.5
end sub
