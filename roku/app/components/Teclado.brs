sub init()
    m.caixa = m.top.findNode("teclas")
    m.teclas = []
    m.onde = 0
    m.top.focusable = true
    m.top.observeField("focusedChild", "pintar")
end sub

sub tecla(rotulo as string, valor as string, x as integer, y as integer, w as integer, h as integer, tam as integer)
    g = m.caixa.createChild("Group")
    g.translation = [x, y]
    fundo = g.createChild("Poster")
    fundo.uri = "pkg:/img/r10.9.png"
    fundo.width = w
    fundo.height = h
    l = g.createChild("Label")
    l.width = w
    l.height = h
    l.horizAlign = "center"
    l.vertAlign = "center"
    l.text = rotulo
    f = CreateObject("roSGNode", "Font")
    f.uri = "pkg:/fontes/forte.ttf"
    f.size = tam
    l.font = f
    m.teclas.push({ valor: valor, x: x, y: y, w: w, h: h, fundo: fundo, rotulo: l })
end sub

sub montar()
    m.caixa.removeChildrenIndex(m.caixa.getChildCount(), 0)
    m.teclas = []
    m.onde = 0
    if m.top.modo = "codigo" then
        for i = 1 to 9
            tecla(i.toStr(), i.toStr(), ((i - 1) mod 3) * 164, int((i - 1) / 3) * 104, 150, 90, 40)
        end for
        tecla("Limpar", "limpar", 0, 312, 150, 90, 28)
        tecla("0", "0", 164, 312, 150, 90, 40)
        tecla("Apagar", "apagar", 328, 312, 150, 90, 28)
        m.onde = 4
    else
        letras = "abcdefghijklmnopqrstuvwxyz1234567890"
        for i = 0 to 35
            c = mid(letras, i + 1, 1)
            r = c
            if m.top.modo = "nome" then r = ucase(c)
            tecla(r, c, (i mod 6) * 76, int(i / 6) * 70, 68, 62, 30)
        end for
        tecla("Espaço", " ", 0, 420, 144, 62, 24)
        tecla("Apagar", "apagar", 152, 420, 144, 62, 24)
        tecla("Limpar", "limpar", 304, 420, 144, 62, 24)
        if m.top.modo = "nome" then tecla("Continuar", "seguir", 0, 498, 448, 78, 30)
    end if
    pintar()
end sub

sub pintar()
    aqui = m.top.hasFocus()
    for i = 0 to m.teclas.count() - 1
        t = m.teclas[i]
        if aqui and i = m.onde then
            t.fundo.blendColor = "0xF6B94AFF"
            t.rotulo.color = "0x1C1303FF"
        else
            t.fundo.blendColor = "0x252A3AFF"
            t.rotulo.color = "0xF5F4F1FF"
        end if
    end for
end sub

' Procura a tecla mais perto na direção pedida; sem nenhuma, devolve falso e a tela decide.
function andar(dx as integer, dy as integer) as boolean
    a = m.teclas[m.onde]
    ax = a.x + a.w / 2
    ay = a.y + a.h / 2
    melhor = -1
    nota = 999999
    for i = 0 to m.teclas.count() - 1
        b = m.teclas[i]
        vx = b.x + b.w / 2 - ax
        vy = b.y + b.h / 2 - ay
        frente = vx * dx + vy * dy
        lado = abs(vx * dy) + abs(vy * dx)
        if i <> m.onde and frente > 5 and (dy <> 0 or lado < 20) then
            n = frente * 3 + lado
            if n < nota then
                nota = n
                melhor = i
            end if
        end if
    end for
    if melhor < 0 then return false
    m.onde = melhor
    pintar()
    return true
end function

sub apertar(v as string)
    t = m.top.texto
    if v = "limpar" then
        t = ""
    else if v = "apagar" then
        t = left(t, len(t) - 1)
    else if v = "seguir" then
        m.top.seguir = true
        return
    else if len(t) < m.top.maximo then
        if m.top.modo = "nome" and (t = "" or right(t, 1) = " ") then v = ucase(v)
        if v = " " and (t = "" or right(t, 1) = " ") then return
        t = t + v
    end if
    m.top.texto = t
end sub

function onKeyEvent(k as string, apertou as boolean) as boolean
    if not apertou or m.teclas.count() = 0 then return false
    if k = "left" then return andar(-1, 0)
    if k = "right" then return andar(1, 0)
    if k = "up" then return andar(0, -1)
    if k = "down" then return andar(0, 1)
    if k = "OK" then
        apertar(m.teclas[m.onde].valor)
        return true
    end if
    if k = "replay" then
        apertar("apagar")
        return true
    end if
    ' letras e números digitados no aplicativo da Roku no celular
    if left(k, 4) = "Lit_" and len(k) = 5 then
        v = lcase(right(k, 1))
        for each t in m.teclas
            if t.valor = v then
                apertar(v)
                return true
            end if
        end for
    end if
    return false
end function
