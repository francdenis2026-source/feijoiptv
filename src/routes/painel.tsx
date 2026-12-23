import { createFileRoute, redirect } from "@tanstack/react-router";

// O IPTVFeijó é um app estático em public/tv: o mesmo código roda na web, no APK e na TV Samsung.
export const Route = createFileRoute("/painel")({
  beforeLoad: () => {
    throw redirect({ href: "/tv/painel.html" });
  },
  head: () => ({
    meta: [
      { title: "Painel do IPTVFeijó" },
      {
        name: "description",
        content: "TV e rádio abertas em um só lugar. Feito em Feijó, no Acre, por Franc D'nis.",
      },
    ],
  }),
});
