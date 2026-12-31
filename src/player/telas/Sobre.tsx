import { CIDADE, Monograma } from "../assinatura";
import {
  AppWindow,
  Clapperboard,
  Code2,
  Film,
  Globe,
  LockKeyhole,
  MessageCircle,
  Scale,
  ShieldCheck,
  Smartphone,
  Tv as IconeTv,
} from "lucide-react";
import { useState } from "react";
import { contar, useTv } from "../contexto";
import { Filtros } from "../pecas";
import { Sala } from "../sala";

const FAZ = [
  { nome: "Players de TV", Icone: IconeTv },
  { nome: "Sites", Icone: AppWindow },
  { nome: "Aplicativos", Icone: Smartphone },
  { nome: "Sistemas", Icone: Code2 },
];

export function Sobre() {
  const tv = useTv();
  const c = tv.cfg;
  const temas = [
    {
      id: "projeto",
      nome: "O projeto",
      Icone: Clapperboard,
      texto: `O ${c.nome} organiza em um só lugar sinais de TV e rádio que já estão abertos na internet, do Brasil e do mundo.`,
    },
    {
      id: "pirataria",
      nome: "Sem pirataria",
      Icone: ShieldCheck,
      texto:
        "Só entram canais abertos e links públicos, oferecidos de graça pelas próprias emissoras ou por seus distribuidores. O player não hospeda, não grava e não retransmite vídeo. Não quebra proteção e não inclui canais pagos.",
    },
    {
      id: "sites",
      nome: "Sites oficiais",
      Icone: Globe,
      texto:
        "Globo, Band e outras redes só liberam o sinal nas próprias plataformas. Nesses casos, o player leva você ao endereço oficial.",
    },
    {
      id: "filmes",
      nome: "Filmes",
      Icone: Film,
      texto:
        "Os filmes e desenhos estão em domínio público ou têm licença Creative Commons, e vêm do Internet Archive. A licença aparece na ficha de cada título. As cenas da tela de entrada são de Sintel, Tears of Steel, Big Buck Bunny e Caminandes, da Blender Foundation (CC BY).",
    },
    {
      id: "dados",
      nome: "Seus dados",
      Icone: LockKeyhole,
      texto:
        "Para manter o serviço e a segurança, guardamos o nome do seu cadastro, o PIN usado, o tipo de aparelho, o endereço de internet (IP), o canal aberto e quantos dados ele baixou. Não pedimos documento nem localização. Para apagar tudo, peça a quem passou o seu PIN.",
    },
    {
      id: "direitos",
      nome: "Direitos",
      Icone: Scale,
      texto: `Marcas e conteúdos pertencem às suas emissoras. Se você representa uma delas e quer corrigir ou retirar um link, ${c.contato ? "escreva para " + c.contato : "fale com o desenvolvedor"}. O player usa hls.js (Apache 2.0), ícones Lucide (ISC) e as fontes Bricolage Grotesque e Figtree (OFL).`,
    },
  ];
  const [tema, setTema] = useState("projeto");
  const soma = contar(tv.visiveis);
  const digitos = c.contato.replace(/\D/g, "");
  const link = c.contato.includes("@")
    ? "mailto:" + c.contato
    : digitos.length >= 10
      ? "https://wa.me/" + (digitos.length <= 11 ? "55" : "") + digitos
      : "";
  /* a ficha técnica corre como nos créditos de um filme: função de um lado, nome do outro */
  const ficha = [
    ["Produção", c.nome],
    ["Criação e programação", c.dev],
    ["Feito em", CIDADE],
    ["Em cartaz", "Celular, computador e TV"],
  ];
  return (
    <div className="v-sobre">
      <section className="creditos">
        <Sala />
        <div className="telao">
          <Monograma />
          <p>Criado e desenvolvido por</p>
          <h1>{c.dev}</h1>
          <dl>
            {ficha.map(([papel, nome]) => (
              <div key={papel}>
                <dt>{papel}</dt>
                <dd>{nome}</dd>
              </div>
            ))}
          </dl>
        </div>
        <footer>
          <p>Também cria sob medida</p>
          <ul className="traz">
            {FAZ.map(({ nome, Icone }) => (
              <li key={nome}>
                <Icone /> {nome}
              </li>
            ))}
          </ul>
          {link && (
            <a className="bt pri f" href={link} target="_blank" rel="noreferrer">
              <MessageCircle /> {c.contato}
            </a>
          )}
        </footer>
      </section>
      <section className="saiba">
        <h2>{c.frase}</h2>
        <dl className="soma" aria-label="Tamanho do catálogo">
          {soma.partes.map((p) => (
            <div key={p.id}>
              <dt>{p.nome}</dt>
              <dd>{p.n}</dd>
            </div>
          ))}
        </dl>
        <Filtros
          rotulo="Sobre o projeto"
          classe="filtros temas"
          itens={temas}
          sel={tema}
          ao={setTema}
        />
        <p className="entra tema" key={tema}>
          {temas.find((t) => t.id === tema)?.texto}
        </p>
      </section>
    </div>
  );
}
