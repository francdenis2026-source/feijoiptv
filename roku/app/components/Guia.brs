' Categorias ao lado, destaque em cima e a grade de canais. A busca usa os mesmos cartões.

function tintaDe(id as string) as string
    t = {
        favoritos: "#ff5c7a", recentes: "#9fb0c8", norte: "#5ccf9a", abertas: "#5aa9ff", noticias: "#ff6b6b",
        infantil: "#ffc14d", filmes: "#f2784b", variedades: "#ffd166", esportes: "#7bd64f", historia: "#d9a86c",
        series: "#6fc7ff", natureza: "#6ddc7c", musica: "#ff7eb0", regionais: "#4cc9c0", educacao: "#8fb4ff",
        religiosos: "#e8d28a", latinos: "#ffae42", mundo: "#59c3e8", buscar: "#f6b94a", sobre: "#a9adba"
    }
    t["radio-amazonia"] = "#5ccf9a"
    t["radio-noticias"] = "#ff6b6b"
    t["radio-musica"] = "#ff7eb0"
    if t[id] <> invalid then return corRoku(t[id])
    return "0xA9ADBAFF"
end function

function iconeDe(id as string, tipo as string) as string
    if tintaDe(id) <> "0xA9ADBAFF" or id = "sobre" then return id
    if tipo = "radio" then return "radio-musica"
    if tipo = "filme" then return "filmes"
    return "abertas"
end function

function pessoais(ids as object) as object
    l = []
    for each id in ids
        if m.porId[id] <> invalid then l.push(m.porId[id])
    end for
    return l
end function

' Monta a coluna. Mantém a categoria em que a pessoa estava.
sub montarLateral()
    antes = "abertas"
    if m.grupo <> invalid then antes = m.grupo.chave
    m.grupos = [{ chave: "buscar", cat: "buscar", nome: "Buscar", itens: [], tipo: "" }]
    l = pessoais(m.favoritos)
    if l.count() > 0 then m.grupos.push({ chave: "favoritos", cat: "favoritos", nome: "Favoritos", itens: l, tipo: "" })
    l = pessoais(m.recentes)
    if l.count() > 0 then m.grupos.push({ chave: "recentes", cat: "recentes", nome: "Vistos por último", itens: l, tipo: "" })
    for each tipo in ["tv", "filme", "radio"]
        por = {}
        for each c in m.canais
            if c.tipo = tipo then
                if por[c.cat] = invalid then por[c.cat] = []
                por[c.cat].push(c)
            end if
        end for
        for each cat in m.categorias
            if por[cat.id] <> invalid then
                nome = cat.nome
                if tipo = "filme" then
                    if cat.id = "infantil" then nome = "Desenhos clássicos"
                    if cat.id = "filmes" then nome = "Filmes clássicos"
                end if
                chave = cat.id
                if tipo <> "tv" then chave = tipo + "-" + cat.id
                m.grupos.push({ chave: chave, cat: cat.id, nome: nome, itens: por[cat.id], tipo: tipo })
            end if
        end for
    end for
    m.grupos.push({ chave: "sobre", cat: "sobre", nome: "Sobre", itens: [], tipo: "" })

    raiz = CreateObject("roSGNode", "ContentNode")
    onde = 1
    for i = 0 to m.grupos.count() - 1
        g = m.grupos[i]
        conta = ""
        if g.itens.count() > 0 then conta = g.itens.count().toStr()
        n = raiz.createChild("ContentNode")
        n.addFields({ conta: conta, icone: iconeDe(g.cat, g.tipo), tinta: tintaDe(g.cat) })
        n.title = g.nome
        if g.chave = antes then onde = i
    end for
    m.montando = true
    m.n.lateral.content = raiz
    m.n.lateral.jumpToItem = onde
    m.montando = false
    m.n.soma.text = m.canais.count().toStr() + " canais, rádios e filmes"
    mostrarGrupo(onde)
end sub

' Aberto pela busca da Roku ou pelo celular, o canal pode não estar na categoria da tela
sub mostrarGrupoDe(c as object)
    if m.grupo <> invalid then
        for each x in m.grupo.itens
            if x.id = c.id then return
        end for
    end if
    for i = 0 to m.grupos.count() - 1
        g = m.grupos[i]
        if g.tipo = c.tipo and g.itens.count() > 0 and g.itens[0].cat = c.cat then
            m.montando = true
            m.n.lateral.jumpToItem = i
            m.montando = false
            mostrarGrupo(i)
            m.foco = c
            return
        end if
    end for
end sub

function itemDe(c as object, raiz as object) as object
    cores = pintarCanal(c)
    n = raiz.createChild("ContentNode")
    letras = c.nome
    if c.tipo <> "filme" then letras = sigla(c.nome)
    n.addFields({
        canal: c.id, apoio: subtitulo(c), logo: noSite(c.logo), fundo: cores.fundo, tinta: cores.tinta, sigla: letras,
        filme: c.tipo = "filme", amado: tem(m.favoritos, c.id), tocando: tocaAgora(c.id)
    })
    n.title = c.nome
    return n
end function

function subtitulo(c as object) as string
    s = c.regiao
    if c.altura <> invalid and c.altura >= 720 then
        if s <> "" then s = s + " · "
        s = s + "HD"
    end if
    return s
end function

function tocaAgora(id as string) as boolean
    return m.atual <> invalid and m.atual.id = id
end function

sub mostrarGrupo(i as integer)
    g = m.grupos[i]
    if g = invalid or g.itens.count() = 0 then return
    m.grupo = g
    raiz = CreateObject("roSGNode", "ContentNode")
    filmes = true
    for each c in g.itens
        itemDe(c, raiz)
        if c.tipo <> "filme" then filmes = false
    end for
    gr = m.n.grade
    if filmes then
        gr.numColumns = 6
        gr.itemSize = [212, 353]
        gr.itemSpacing = [6, 6]
    else
        gr.numColumns = 4
        gr.itemSize = [321, 263]
        gr.itemSpacing = [6, 6]
    end if
    gr.numRows = 3
    gr.content = raiz
    m.n.titulo.text = g.nome
    opcoes = " opções"
    if g.itens.count() = 1 then opcoes = " opção"
    m.n.tituloConta.text = g.itens.count().toStr() + opcoes
    m.n.tituloConta.translation = [536 + m.n.titulo.boundingRect().width + 18, 470]
    m.foco = g.itens[0]
    mostrarDestaque()
end sub

' Refaz corações e "Tocando agora" sem remontar a grade
sub atualizarCartoes()
    for each gr in [m.n.grade, m.n.bGrade]
        if gr.content <> invalid then
            for i = 0 to gr.content.getChildCount() - 1
                n = gr.content.getChild(i)
                amado = tem(m.favoritos, n.canal)
                toca = tocaAgora(n.canal)
                if n.amado <> amado or n.tocando <> toca then n.setFields({ amado: amado, tocando: toca })
            end for
        end if
    end for
end sub

function nomeDaCategoria(c as object) as string
    if c.tipo = "filme" then
        if c.cat = "infantil" then return "Desenho"
        return "Filme"
    end if
    for each x in m.categorias
        if x.id = c.cat then return x.nome
    end for
    return ""
end function

sub mostrarDestaque()
    c = m.foco
    if c = invalid then return
    cores = pintarCanal(c)
    n = m.n
    n.dFundo.blendColor = cores.tom
    n.dLogoFundo.blendColor = cores.fundo
    n.dSigla.color = cores.tinta
    filme = c.tipo = "filme"
    n.dLogo.uri = noSite(c.logo)
    n.dSigla.text = sigla(c.nome)
    n.dSigla.visible = n.dLogo.uri = "" or n.dLogo.loadStatus = "failed"
    n.dVivo.visible = not filme
    n.dVivoTexto.visible = not filme
    x = 168
    if filme then x = 40
    n.dCat.translation = [x, 36]
    s = subtitulo(c)
    if s <> "" then s = " · " + s
    n.dCat.text = nomeDaCategoria(c) + s
    n.dNome.text = c.nome
    p = noAr(c.id)
    temProg = p.agora <> invalid
    if temProg then
        n.dDesc.text = "Agora: " + p.agora.titulo
        n.dDesc.maxLines = 1
        n.dBarra.width = 560 * p.parte
        n.dDepois.text = ""
        if p.depois <> invalid then n.dDepois.text = "A seguir, " + horaDe(p.depois.inicio) + ": " + p.depois.titulo
    else
        n.dDesc.maxLines = 2
        if temTexto(c.desc) then
            n.dDesc.text = c.desc
        else if c.tipo = "radio" then
            n.dDesc.text = "Rádio ao vivo."
        else
            n.dDesc.text = "Canal ao vivo, com sinal aberto."
        end if
    end if
    n.dTrilho.visible = temProg
    n.dBarra.visible = temProg
    n.dDepois.visible = temProg
    verbo = "OK para assistir"
    if c.tipo = "radio" then verbo = "OK para ouvir"
    fav = "Tecla * para favoritar"
    if tem(m.favoritos, c.id) then fav = "Tecla * para tirar dos favoritos"
    n.dDica.text = verbo + "   ·   " + fav
    arrumarMini()
end sub

' ---------- eventos ----------
sub aoFocarLateral()
    if m.montando or m.tela <> "guia" then return
    m.n.tFoco.control = "stop"
    m.n.tFoco.control = "start"
end sub

sub aoAssentar()
    i = m.n.lateral.itemFocused
    if i < 0 or i >= m.grupos.count() then return
    if m.grupo <> invalid and m.grupos[i].chave = m.grupo.chave then return
    mostrarGrupo(i)
end sub

sub aoEscolherLateral()
    g = m.grupos[m.n.lateral.itemSelected]
    if g.chave = "buscar" then
        abrirBusca()
    else if g.chave = "sobre" then
        dialogo("FeijoFlix", ["TV, rádio e filmes em um só lugar.", "Reúne sinais que as próprias emissoras deixam abertos na internet e filmes em domínio público ou de licença livre.", "Desenvolvido por Franc D'nis."], ["Fechar"], "")
    else
        irParaGrade()
    end if
end sub

sub irParaGrade()
    m.n.tFoco.control = "stop"
    aoAssentar()
    g = m.grupos[m.n.lateral.itemFocused]
    if g = invalid or g.itens.count() = 0 then return
    m.n.grade.setFocus(true)
    aoFocarGrade()
end sub

sub aoFocarGrade()
    if m.tela <> "guia" or m.grupo = invalid or not m.n.grade.isInFocusChain() then return
    i = m.n.grade.itemFocused
    if i < 0 then i = 0
    c = m.grupo.itens[i]
    if c <> invalid then
        m.foco = c
        mostrarDestaque()
    end if
end sub

sub aoEscolherGrade()
    c = m.grupo.itens[m.n.grade.itemSelected]
    if c = invalid then return
    m.fila = m.grupo.itens
    assistir(c)
end sub

sub favoritar(c as object)
    if tem(m.favoritos, c.id) then
        l = []
        for each id in m.favoritos
            if id <> c.id then l.push(id)
        end for
        m.favoritos = l
        avisar(c.nome + " saiu dos favoritos")
    else
        m.favoritos.unshift(c.id)
        avisar(c.nome + " entrou nos favoritos")
    end if
    gravarMemoria("favoritos", FormatJson(m.favoritos))
    m.refazer = true
    atualizarCartoes()
    if m.tela = "guia" then mostrarDestaque()
end sub

' A coluna muda com favoritos e vistos: só refaz quando a pessoa volta para ela, para nada pular na tela.
sub refazerLateral()
    if not m.refazer then return
    m.refazer = false
    montarLateral()
end sub

function teclaGuia(k as string) as boolean
    naGrade = m.n.grade.isInFocusChain()
    if k = "right" and not naGrade then
        irParaGrade()
        return true
    else if naGrade and (k = "left" or k = "back") then
        refazerLateral()
        m.n.lateral.setFocus(true)
        return true
    else if k = "back" then
        perguntarSaida()
        return true
    else if k = "options" and naGrade and m.foco <> invalid then
        favoritar(m.foco)
        return true
    else if k = "play" then
        if m.atual <> invalid then
            alternar()
        else if naGrade and m.foco <> invalid then
            m.fila = m.grupo.itens
            assistir(m.foco)
        end if
        return true
    end if
    return false
end function

' ---------- busca ----------
sub abrirBusca()
    mostrarTela("busca")
    m.achados = []
    t = m.n.bTeclado
    if t.modo = "" then t.modo = "busca"
    t.setFocus(true)
    aoBuscar()
end sub

sub aoBuscar()
    if m.tela <> "busca" then return
    t = m.n.bTeclado.texto
    m.n.bTexto.text = t + "|"
    if t = "" then
        m.n.bTexto.text = "Canal, rádio ou filme"
        m.n.bTexto.color = "0xA9ADBAFF"
        m.n.bTitulo.text = "Comece a digitar"
        m.n.bGrade.content = CreateObject("roSGNode", "ContentNode")
        m.achados = []
        return
    end if
    m.n.bTexto.color = "0xF5F4F1FF"
    partes = t.trim().split(" ")
    raiz = CreateObject("roSGNode", "ContentNode")
    m.achados = []
    for each c in m.canais
        if c.busca = invalid then c.busca = semAcento(c.nome + " " + nomeDaCategoria(c) + " " + c.regiao)
        serve = true
        for each p in partes
            if instr(1, c.busca, p) = 0 then serve = false
        end for
        if serve and m.achados.count() < 60 then
            m.achados.push(c)
            itemDe(c, raiz)
        end if
    end for
    m.n.bGrade.content = raiz
    q = m.achados.count()
    if q = 0 then
        m.n.bTitulo.text = "Nada com esse nome"
    else if q = 1 then
        m.n.bTitulo.text = "1 resultado"
    else if q = 60 then
        m.n.bTitulo.text = "60 primeiros resultados"
    else
        m.n.bTitulo.text = q.toStr() + " resultados"
    end if
end sub

sub aoEscolherAchado()
    c = m.achados[m.n.bGrade.itemSelected]
    if c = invalid then return
    m.fila = m.achados
    assistir(c)
end sub

function teclaBusca(k as string) as boolean
    naGrade = m.n.bGrade.isInFocusChain()
    if k = "right" and not naGrade then
        if m.achados.count() > 0 then m.n.bGrade.setFocus(true)
        return true
    else if naGrade and (k = "left" or k = "back") then
        m.n.bTeclado.setFocus(true)
        return true
    else if k = "back" then
        mostrarTela("guia")
        refazerLateral()
        m.n.lateral.setFocus(true)
        return true
    else if k = "options" and naGrade then
        i = m.n.bGrade.itemFocused
        if i >= 0 and m.achados[i] <> invalid then favoritar(m.achados[i])
        return true
    else if k = "play" and m.atual <> invalid then
        alternar()
        return true
    end if
    return false
end function
