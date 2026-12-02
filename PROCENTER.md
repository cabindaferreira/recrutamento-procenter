# Recrutamento Procenter

Versão do [OpenATS](https://github.com/chamals3n4/OpenATS) (Apache-2.0) usada pela Procenter em
https://recrutamento.procenter.co.ao. Tudo em **português** e com a imagem da Procenter.

## O que acrescentámos ao OpenATS
**Página de candidaturas (pública)**
- Página de vagas com pesquisa, filtros por departamento/contrato/data, vagas guardadas e
  contagem decrescente até ao fim do prazo.
- Formulário de candidatura com **5 aparências** à escolha no painel (clássico, cartões, passos,
  conversa, barra lateral).
- **Leitura automática do CV** (regras, sem IA): nome, email, telefone, idade, estado civil,
  morada → município de Angola, formação. O candidato só confirma.
- Localização em listas ligadas País › Província › Município (Angola pela Lei 14/24, Moçambique,
  Portugal, Brasil).
- Consentimento para **teste presencial** e email de confirmação ao candidato.

**Painel**
- Painel todo traduzido (cerca de 200 ficheiros), datas pt-PT, cor e logótipo Procenter.
- **Gerir candidatos**: marcas partilhadas pela equipa (visto por, favorito, fixado,
  entrevistado), numeração, Anterior/Seguinte com setas do teclado, filtros por data e por
  **localização** (Província › Município › Bairro).
- **Testes presenciais**: lista de todas as marcações com estado e email de reagendamento.
- Emails ao recrutador com o CV anexado e todas as respostas.
- Modelos de entrevista presencial/videochamada em português.

Migrações novas em `backend/drizzle/0046…0050`. Instalação como no README do OpenATS.
