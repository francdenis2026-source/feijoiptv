' FeijoFlix para Roku. Abre a cena e espera a ordem de sair.
sub Main(args as dynamic)
    tela = CreateObject("roSGScreen")
    porta = CreateObject("roMessagePort")
    tela.setMessagePort(porta)
    entrada = CreateObject("roInput")
    entrada.setMessagePort(porta)
    cena = tela.CreateScene("Cena")
    if args <> invalid and args.contentId <> invalid then cena.abrir = args.contentId
    tela.show()
    cena.observeField("sair", porta)
    while true
        m1 = wait(0, porta)
        t = type(m1)
        if t = "roSGScreenEvent" then
            if m1.isScreenClosed() then return
        else if t = "roSGNodeEvent" then
            if m1.getField() = "sair" then return
        else if t = "roInputEvent" then
            info = m1.getInfo()
            if info <> invalid and info.contentId <> invalid then cena.abrir = info.contentId
        end if
    end while
end sub
