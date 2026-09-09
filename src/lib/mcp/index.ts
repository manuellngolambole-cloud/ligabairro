import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listCampeonatos from "./tools/list-campeonatos";
import getClassificacao from "./tools/get-classificacao";
import listJogos from "./tools/list-jogos";
import getArtilharia from "./tools/get-artilharia";
import getEquipa from "./tools/get-equipa";

const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "liga-bairro",
  title: "Liga Bairro",
  version: "0.1.0",
  instructions:
    "Ferramentas da Liga Bairro: consultar campeonatos, classificações (por grupo quando aplicável), calendário de jogos, artilharia e perfis de equipas. Comece por `list_campeonatos` para obter o ID do campeonato.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [listCampeonatos, getClassificacao, listJogos, getArtilharia, getEquipa],
});
