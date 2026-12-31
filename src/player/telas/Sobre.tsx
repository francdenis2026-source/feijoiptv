import { Monograma } from "../assinatura";
import { AppWindow, Code2, MessageCircle, Smartphone, Tv as IconeTv } from "lucide-react";
import { useState } from "react";
import { contar, useTv } from "../contexto";
import { Filtros } from "../pecas";
import { foto } from "../skins";

const FAZ = [
  {
    id: "tv",
    nome: "TV e players",
    Icone: IconeTv,
    texto: "Players de TV e rádio com a marca do cliente, para navegador, celular e televisão.",
  },
  {
    id: "sites",
    nome: "Sites",
    Icone: AppWindow,
    texto: "Sites rápidos e bonitos para apresentar o seu negócio.",
  },
  {
    id: "apps",
    nome: "Aplicativos",
    Icone: Smartphone,
    texto: "Aplicativos que funcionam no celular, no computador e na TV.",
  },
  {
    id: "sistemas",
    nome: "Sistemas",
    Icone: Code2,
    texto: "Painéis e sistemas sob medida para organizar o dia a dia.",
  },
] as const;

export function Sobre() {
  const tv = useTv();
  const c = tv.cfg;
  const temas = [
    {
      id: "projeto",
      nome: "O projeto",
      texto: `O ${c.nome} organiza em um só lugar sinais de TV e rádio que já estão abertos na internet, do Brasil e do mundo.`,
    },
    {
      id: "pirataria",
      nome: "Sem pirataria",
      texto:
        "Só entram canais abertos e links públicos, oferecidos de graça pelas próprias emissoras ou por seus distribuidores. O player não hospeda, não grava e não retransmite vídeo. Não quebra proteção e não inclui canais pagos.",
    },
    {
      id: "sites",
      nome: "Sites oficiais",
      texto:
        "Globo, Band e outras redes só liberam o sinal nas próprias plataformas. Nesses casos, o player leva você ao endereço oficial.",
    },
    {
      id: "filmes",
      nome: "Filmes",
      texto:
        "Os filmes e desenhos estão em domínio público ou têm licença Creative Commons, e vêm do Internet Archive. A licença aparece na ficha de cada título. As cenas da tela do PIN são de Sintel, Tears of Steel, Big Buck Bunny e Caminandes, da Blender Foundation (CC BY).",
    },
    {
      id: "dados",
      nome: "Seus dados",
      texto:
        "Para manter o serviço e a segurança, guardamos o nome do seu cadastro, o PIN usado, o tipo de aparelho, o endereço de internet (IP), o canal aberto e quantos dados ele baixou. Não pedimos documento nem localização. Para apagar tudo, peça a quem passou o seu PIN.",
    },
    {
      id: "direitos",
      nome: "Direitos",
      texto: `Marcas e conteúdos pertencem às suas emissoras. Se você representa uma delas e quer corrigir ou retirar um link, ${c.contato ? "escreva para " + c.contato : "fale com o desenvolvedor"}. O player usa hls.js (Apache 2.0), ícones Lucide (ISC) e as fontes Bricolage Grotesque e Figtree (OFL).`,
    },
  ];
  const [tema, setTema] = useState("projeto");
  const [faz, setFaz] = useState<(typeof FAZ)[number]["id"]>("tv");
  const soma = contar(tv.visiveis);
  const digitos = c.contato.replace(/\D/g, "");
  const link = c.contato.includes("@")
    ? "mailto:" + c.contato
    : digitos.length >= 10
      ? "https://wa.me/" + (digitos.length <= 11 ? "55" : "") + digitos
      : "";
  return (
    <div className="v-sobre">
      <section className="mural">
        <i
          className="retrato"
          style={{ backgroundImage: `url(${foto("pilha")})` }}
          aria-hidden="true"
        />
        <div className="mural-texto">
          <h1>{c.frase}</h1>
          <dl className="soma" aria-label="Tamanho do catálogo">
            <div>
              <dt>No catálogo</dt>
              <dd>{soma.total}</dd>
            </div>
            {soma.partes.map((p) => (
              <div key={p.id}>
                <dt>{p.nome}</dt>
                <dd>{p.n}</dd>
              </div>
            ))}
          </dl>
          <Filtros rotulo="Sobre o projeto" itens={temas} sel={tema} ao={setTema} />
          <p className="entra tema" key={tema}>
            {temas.find((t) => t.id === tema)?.texto}
          </p>
        </div>
      </section>
      <aside>
        <section className="dev">
          <header>
            <Monograma />
            <div>
              <h2>{c.dev}</h2>
              <p>Desenvolvedor de sites, aplicativos e sistemas. Criador do {c.nome}.</p>
            </div>
          </header>
          <div className="notebook">
            <img
              src={`${import.meta.env.BASE_URL}img/capa-feijoflix.jpg`}
              alt={`Tela de apresentação do ${c.nome}`}
            />
            <i />
          </div>
          <Filtros
            rotulo="O que o desenvolvedor faz"
            classe="filtros blocos"
            itens={[...FAZ]}
            sel={faz}
            ao={setFaz}
          />
          <p className="entra" key={faz}>
            {FAZ.find((x) => x.id === faz)?.texto}
          </p>
        </section>
        <section className="conversa">
          <h2>
            {link ? "Tem uma ideia? Vamos conversar." : "Sites, aplicativos e sistemas sob medida."}
          </h2>
          {link ? (
            <a className="bt pri f" href={link} target="_blank" rel="noreferrer">
              <MessageCircle /> {c.contato}
            </a>
          ) : (
            <p>{c.dev} cria do desenho à publicação, com a marca do cliente.</p>
          )}
        </section>
      </aside>
    </div>
  );
}
