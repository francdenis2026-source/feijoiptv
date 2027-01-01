import json
import unittest
from unittest.mock import patch, Mock
from scripts import sinais


class Sinais(unittest.TestCase):
    @patch.object(sinais, "REPORT")
    @patch.object(sinais, "fontes", return_value=["https://example.org/tv"])
    @patch.object(sinais.time, "sleep")
    @patch.object(sinais, "testar")
    def test_queda_e_retorno(self, teste, pausa, fontes, arquivo):
        arquivo.exists.return_value = False
        for respostas, esperado in [([False, None], 0), ([False, False], 1), ([None], 1), ([True], 0)]:
            teste.side_effect = respostas
            sinais.main()
            dados = arquivo.write_text.call_args.args[0]
            self.assertEqual(len(json.loads(dados)["fora"]), esperado)
            self.assertNotIn("example.org", dados)
            arquivo.exists.return_value = True
            arquivo.read_text.return_value = dados

    @patch.object(sinais.socket, "gethostbyname", side_effect=["8.8.8.8", "127.0.0.1"])
    @patch.object(sinais.http.client, "HTTPSConnection")
    def test_variante_privada(self, conexao, dns):
        resposta = Mock(status=200)
        resposta.read.side_effect = [b"#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1\nhttps://localhost/v", b""]
        conexao.return_value.getresponse.return_value = resposta
        self.assertIsNone(sinais.testar("https://example.org/tv"))
        self.assertEqual(conexao.call_count, 1)
