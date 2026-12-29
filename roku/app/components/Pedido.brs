sub init()
    m.top.functionName = "buscar"
end sub

sub buscar()
    porta = CreateObject("roMessagePort")
    r = CreateObject("roUrlTransfer")
    r.setMessagePort(porta)
    r.setCertificatesFile("common:/certs/ca-bundle.crt")
    r.initClientCertificates()
    r.retainBodyOnError(true)
    r.setUrl(m.top.url)
    if m.top.chave <> "" then r.addHeader("apikey", m.top.chave)
    codigo = 0
    texto = ""
    if m.top.corpo <> "" then
        r.addHeader("Content-Type", "application/json")
        foi = r.asyncPostFromString(m.top.corpo)
    else
        foi = r.asyncGetToString()
    end if
    if foi then
        e = wait(m.top.espera, porta)
        if type(e) = "roUrlEvent" then
            codigo = e.getResponseCode()
            texto = e.getString()
        else
            r.asyncCancel()
        end if
    end if
    m.top.codigo = codigo
    m.top.resposta = texto
end sub
