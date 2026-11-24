# Gabarito de Manutenção do Changelog (Para o Agente IA)

Para garantir que um agente de IA mantenha exatamente o mesmo padrão do seu `changelog.md`, ele deve seguir este conjunto estrito de regras de formatação, sintaxe e organização.

## Regras de Estrutura e Escrita

- **Padrão Base:** Seguir o formato [Keep a Changelog](https://keepachangelog.com/pt-BR/).
- **Voz e Tempo Verbal:** Utilizar sempre a voz passiva ou o particípio passado no início de cada bullet point (ex: _Criado_, _Definida_, _Instalado_, _Configurado_).
- **Concordância:** O verbo inicial deve concordar em gênero e número com o item modificado (ex: _Criada a base_, _Definido o uso_, _Adicionadas regras_).
- **Granularidade (Bullet Points):** Toda alteração deve ser um item de lista (`* `). Alterações complexas devem usar listas aninhadas com recuo de dois espaços.
- **Nível de Detalhe:** Cada bullet deve representar uma alteração funcional, estrutural ou arquitetural relevante. Evite registrar detalhes internos de implementação que não contribuam para a compreensão da evolução do projeto.
- **Subcategorias:** Permitido e encorajado o uso de sufixos na categoria para agrupar configurações técnicas sob o formato `### Categoria — Contexto` (ex: `### Added — VS Code Configuration`).
- **Formatação Markdown:**
  - Nomes de arquivos, comandos, extensões, variáveis e valores devem estar em _inline code_ (ex: `node_modules`, `"type": "module"`).
  - Termos conceituais importantes podem ser destacados em **negrito** (ex: **Single Responsibility Principle**).
- **Pontuação:** Todo bullet point deve terminar obrigatoriamente com ponto final (`.`).

## Regras de Organização

### Versionamento

- Caso exista uma seção `## [Unreleased]`, novas alterações devem ser adicionadas nela.
- Nunca criar uma nova versão automaticamente.
- Somente criar uma nova versão quando explicitamente solicitado.

### Classificação das Alterações

- **Added:** Novas funcionalidades, módulos, arquivos, recursos ou integrações.
- **Changed:** Alterações de comportamento, arquitetura, documentação, configurações ou melhorias em funcionalidades existentes.
- **Deprecated:** Funcionalidades marcadas para futura remoção.
- **Removed:** Funcionalidades, arquivos, módulos ou recursos removidos.
- **Fixed:** Correções de bugs ou comportamentos incorretos.
- **Security:** Alterações relacionadas à segurança.
- **Architecture:** Mudanças estruturais que afetam a organização, responsabilidades, padrões arquiteturais ou a base do projeto.

### Ordem das Categorias

As categorias devem ser mantidas na seguinte ordem:

1. `Architecture`
2. `Security`
3. `Added`
4. `Changed`
5. `Deprecated`
6. `Removed`
7. `Fixed`

### Ordem das Entradas

- Novas entradas devem ser adicionadas ao final da categoria correspondente.
- A estrutura existente do changelog deve ser preservada.

## Regras para Atualização

- Nunca registrar duas vezes a mesma alteração, mesmo que ela apareça em múltiplos commits.
- Commits relacionados à mesma funcionalidade devem ser agrupados em um único bullet sempre que isso melhorar a legibilidade.
- Não registrar commits exclusivamente relacionados a:
  - merges;
  - resolução de conflitos;
  - ajustes de formatação;
  - versionamentos automáticos;
  - alterações temporárias;
  - commits de teste.
- Nunca copiar literalmente a mensagem do commit. A entrada do changelog deve descrever a alteração realizada, preservando seu significado técnico.
- Caso a mensagem do commit seja insuficiente para descrever a alteração, consultar o diff (`git show`) antes de atualizar o changelog.

## Modelo Base (Template para a IA)

```markdown
## [Versão] - AAAA-MM-DD ou [Unreleased]

### [Categoria Padrão: Added, Changed, Deprecated, Removed, Fixed, Security, Architecture] — [Contexto Opcional]

- [Verbo no particípio passado] [ação realizada/recurso modificado].
- [Verbo no particípio passado] [configuração macro]:
  - [Detalhe 1].
  - [Detalhe 2].
```
