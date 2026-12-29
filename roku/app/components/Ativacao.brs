' Nome e código. Cada código vale em um aparelho por vez: quem decide é o banco.

sub abrirAtivacao()
    porques = {
        removido: "Sua sessão foi encerrada. Digite seu código para entrar de novo.",
        outro: "Seu código foi usado em outro aparelho, e este saiu. Para voltar a assistir aqui, digite o código de novo.",
        bloqueado: "Este aparelho está bloqueado. Fale com quem passou o código.",
        vencido: "Seu código venceu. Peça a renovação a quem passou o código."
    }
    erro = ""
    if m.impedido <> "" and porques[m.impedido] <> invalid then erro = porques[m.impedido]
    m.n.aErro.text = erro
    if m.top.dialog <> invalid then
        m.aoResponder = ""
        m.top.dialog.close = true
    end if
    m.quem = lerMemoria("quem", "")
    mostrarTela("ativar")
    if m.quem = "" then passoNome() else passoCodigo()
end sub

sub passoNome()
    m.passo = "nome"
    m.n.aTitulo.text = "Qual é o seu nome?"
    m.n.aTexto.text = "Este aparelho fica registrado com ele. Na próxima tela você digita o código."
    m.n.aPainel.translation = [1090, 160]
    m.n.aPainel.width = 548
    m.n.aPainel.height = 760
    m.n.aCasas.visible = false
    m.n.aNome.visible = true
    m.n.aNome.translation = [1140, 200]
    t = m.n.aTeclado
    t.translation = [1140, 300]
    t.maximo = 32
    t.modo = "nome"
    t.texto = m.quem
    t.setFocus(true)
    aoDigitar()
end sub

sub passoCodigo()
    m.passo = "codigo"
    m.n.aTitulo.text = "Digite seu código"
    m.n.aTexto.text = "Use o código de 6 dígitos que você recebeu. Ele funciona em um aparelho por vez: ao entrar aqui, o anterior sai."
    m.n.aPainel.translation = [1080, 200]
    m.n.aPainel.width = 578
    m.n.aPainel.height = 640
    m.n.aNome.visible = false
    casas = m.n.aCasas
    casas.visible = true
    casas.translation = [1130, 250]
    if casas.getChildCount() = 0 then
        for i = 0 to 5
            f = casas.createChild("Poster")
            f.uri = "pkg:/img/r10.9.png"
            f.width = 70
            f.height = 88
            f.translation = [i * 81.6, 0]
            l = casas.createChild("Label")
            l.width = 70
            l.height = 88
            l.translation = [i * 81.6, 0]
            l.horizAlign = "center"
            l.vertAlign = "center"
            fo = CreateObject("roSGNode", "Font")
            fo.uri = "pkg:/fontes/titulo.ttf"
            fo.size = 44
            l.font = fo
        end for
    end if
    t = m.n.aTeclado
    t.translation = [1130, 378]
    t.maximo = 6
    t.modo = "codigo"
    t.texto = ""
    t.setFocus(true)
    aoDigitar()
end sub

sub aoDigitar()
    if m.tela <> "ativar" then return
    t = m.n.aTeclado.texto
    if t <> "" and not m.conferindo then m.n.aErro.text = ""
    if m.passo = "nome" then
        m.n.aNome.text = t + "|"
        return
    end if
    for i = 0 to 5
        f = m.n.aCasas.getChild(i * 2)
        m.n.aCasas.getChild(i * 2 + 1).text = mid(t, i + 1, 1)
        if i = len(t) then f.blendColor = "0x6B5630FF" else f.blendColor = "0x252A3AFF"
    end for
    if len(t) = 6 and not m.conferindo then conferir(t)
end sub

sub aoSeguir()
    if m.tela <> "ativar" or m.passo <> "nome" then return
    nome = m.n.aTeclado.texto.trim()
    if len(nome) < 2 then
        m.n.aErro.text = "Escreva seu nome para continuar."
        return
    end if
    m.quem = nome
    gravarMemoria("quem", nome)
    m.n.aErro.text = ""
    passoCodigo()
end sub

sub conferir(codigo as string)
    m.conferindo = true
    m.n.aErro.text = "Conferindo…"
    rpc("tv_ativar", { p_codigo: codigo, p_aparelho: aparelho(), p_nome: m.quem + " · TV Roku", p_info: ficha() }, "aoAtivar", 12000)
end sub

sub aoAtivar(e as object)
    r = lerResposta(e)
    m.conferindo = false
    if r <> invalid and temTexto(r.chave) then
        m.chave = r.chave
        gravarMemoria("chave", m.chave)
        m.impedido = ""
        m.online = true
        m.n.aErro.text = ""
        entrar()
        return
    end if
    erro = "O FeijoFlix não respondeu. Confira a internet da TV e tente de novo."
    if r <> invalid then
        erro = "O código não foi aceito."
        if temTexto(r.erro) then erro = r.erro
    end if
    m.n.aTeclado.texto = ""
    m.n.aErro.text = erro
end sub

function teclaAtivar(k as string) as boolean
    if k = "back" then
        if m.passo = "codigo" then passoNome() else perguntarSaida()
        return true
    end if
    return false
end function
