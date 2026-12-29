sub init()
    m.fundo = m.top.findNode("fundo")
    m.icone = m.top.findNode("icone")
    m.nome = m.top.findNode("nome")
    m.conta = m.top.findNode("conta")
end sub

sub mostrar()
    c = m.top.itemContent
    if c = invalid then return
    m.nome.text = c.title
    m.conta.text = c.conta
    m.icone.uri = "pkg:/img/cat/" + c.icone + ".png"
    pintar()
end sub

sub pintar()
    c = m.top.itemContent
    if c = invalid then return
    nela = m.top.focusPercent > 0.5
    comando = nela and m.top.listHasFocus
    m.fundo.visible = nela
    if comando then
        m.fundo.blendColor = "0xF6B94AFF"
        m.nome.color = "0x1C1303FF"
        m.conta.color = "0x1C1303FF"
        m.icone.blendColor = "0x1C1303FF"
    else
        m.fundo.blendColor = "0x252A3AFF"
        m.nome.color = "0xF5F4F1FF"
        m.conta.color = "0xA9ADBAFF"
        m.icone.blendColor = c.tinta
    end if
end sub
