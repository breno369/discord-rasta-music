# Changelog

Todas as alterações relevantes deste projeto serão documentadas neste arquivo.

O formato segue as recomendações do [Keep a Changelog](https://keepachangelog.com/pt-BR/).

## [Unreleased]

### Added

- Criada a base inicial do projeto Node.js.
- Definido uso de ES Modules através de `"type": "module"`.
- Definido projeto como privado através de `"private": true`.
- Definidas versões mínimas suportadas:

  - Node.js `>=22.0.0`.
  - pnpm `>=10.0.0`.

- Criada configuração inicial de gerenciamento de dependências utilizando pnpm.

### Architecture

- Definida arquitetura modular do bot.
- Definido princípio de responsabilidade única (**Single Responsibility Principle**).
- Definido que cada módulo possui estado privado.
- Definido que comunicação entre módulos ocorre exclusivamente através da API pública de cada módulo.
- Definido que nenhuma camada pode ignorar o fluxo arquitetural.
- Definido que a estrutura de diretórios é imutável após o início do desenvolvimento.
- Definido que alterações estruturais devem ser decididas antes da implementação.

### Added — Development Environment

- Inicializado controle de versão com Git.
- Criado `.gitignore`.
- Configurados arquivos ignorados:

  - `node_modules`.
  - arquivos de ambiente.
  - logs.
  - arquivos temporários.
  - arquivos de build.
  - arquivos de cobertura.
  - arquivos específicos de IDE.

### Added — EditorConfig

- Criado `.editorconfig`.
- Definidos padrões globais:

  - Charset UTF-8.
  - Final de linha LF.
  - Inserção obrigatória de quebra de linha final.
  - Remoção de espaços extras no final das linhas.
  - Indentação utilizando espaços.
  - Indentação definida em 2 espaços.

### Added — ESLint

- Instalado ESLint.
- Configurado ESLint utilizando Flat Config.
- Adicionado suporte ao ambiente Node.js.
- Configurado suporte a ES Modules.
- Adicionadas regras de qualidade de código:

  - Proibição de variáveis não utilizadas.
  - Permissão para ignorar parâmetros prefixados com `_`.
  - Obrigatoriedade de igualdade estrita.
  - Proibição do uso de `var`.
  - Obrigatoriedade de utilização de `const` quando possível.
  - Obrigatoriedade de chaves em estruturas condicionais.
  - Controle de múltiplas linhas vazias.
  - Proibição de espaços no final das linhas.
  - Proibição de condições constantes acidentais.
  - Proibição de imports duplicados.
  - Obrigatoriedade de shorthand em objetos.
  - Obrigatoriedade de template strings quando aplicável.
  - Preferência por arrow functions em callbacks.
  - Proibição de código inalcançável.
  - Proibição de shadowing de variáveis.
  - Aviso para casos específicos de destructuring.

### Added — Logging Rules

- Definida proibição do uso direto de:

  - `console.log`.
  - `console.error`.
  - `console.warn`.
  - `console.info`.

- Definido que todos os logs deverão utilizar o módulo próprio de logging.

### Added — Prettier

- Instalado Prettier.

- Instalado `eslint-config-prettier`.

- Configurada integração entre ESLint e Prettier.

- Criado `.prettierignore`.

- Definidas regras de formatação:

  - Largura máxima de linha: 100 caracteres.
  - Indentação: 2 espaços.
  - Sem utilização de tabs.
  - Uso obrigatório de ponto e vírgula.
  - Uso de aspas simples.
  - Vírgulas finais habilitadas.
  - Espaçamento interno de objetos habilitado.
  - Parênteses obrigatórios em arrow functions.
  - Final de linha LF.

### Added — VS Code Configuration

- Criada configuração específica para VS Code.

- Adicionados arquivos:

  - `.vscode/settings.json`.
  - `.vscode/extensions.json`.

- Configurado:

  - Formatação ao salvar.
  - Correção automática pelo ESLint.
  - Validação de arquivos JavaScript.
  - Final de linha LF.
  - Inserção automática de quebra de linha final.
  - Remoção de espaços extras.

### Added — Project Scripts

Definidos scripts planejados para o `package.json`:

- `start`

  - Inicialização da aplicação.

- `dev`

  - Execução em modo desenvolvimento utilizando watcher nativo do Node.js.

- `lint`

  - Verificação de qualidade pelo ESLint.

- `lint:fix`

  - Correção automática pelo ESLint.

- `format`

  - Formatação utilizando Prettier.

- `format:check`

  - Verificação de formatação.

- `check`

  - Execução das validações principais do projeto.

### Added — Technical Decisions

- Definida abstração para a camada de obtenção de músicas.
- Definido que o restante do sistema não terá conhecimento da ferramenta utilizada para download ou reprodução.
- Definido fluxo:

```
Sistema
    ↓
Downloader Interface
    ↓
Implementação concreta
```

- Definido que a implementação do downloader poderá ser substituída futuramente sem alterar os demais módulos.

### Architecture — Boot Foundation

- Definida a sequência de inicialização: configuração, logger, cliente Discord, eventos, comandos e login.
- Definido carregamento dinâmico de eventos e comandos a partir de `src/events/` e `src/commands/` via API pública dos módulos.
- Definido registro de Slash Commands no evento `clientReady`, sem criar Players, Filas ou conexões de voz no boot.

### Added — Configuration and Logging

- Criado `src/config.js` com validação obrigatória de `DISCORD_TOKEN` e parsing seguro de variáveis numéricas opcionais.
- Criada a API pública `get()`, `has()` e `reload()` para acesso às configurações.
- Finalizado `src/utils/logger.js` com instância reutilizável do Pino integrada a `.pino-prettyrc`.
- Centralizadas constantes de configuração, mensagens de erro e comandos em `src/constants/`.

### Added — Discord Client and Commands

- Criado `src/client/discord-client.js` com `Client` e intents `Guilds`, `GuildVoiceStates` e `GuildMessages`.
- Implementados `src/client/event-loader.js` e `src/client/command-loader.js` para descoberta dinâmica de módulos.
- Adicionados eventos `clientReady` e `interactionCreate` com roteamento de interações para os comandos registrados.
- Adicionado comando `/ping` em `src/commands/utility/ping.js` para validar o fluxo end-to-end.

### Changed — Development Scripts

- Ajustado o script `dev` para executar `src/app.js` com `--watch`, substituindo `src/utils/logger.js`.

### Fixed — Boot Entry Point

- Corrigido `src/app.js` para iniciar a aplicação via `pnpm start` e `pnpm run dev`.
- Corrigida a configuração do Pino para utilizar `transport` com `pino-pretty`.
- Removidos os logs de demonstração e o child logger temporário de `src/utils/logger.js`.

---

## [0.1.0] - Em desenvolvimento

### Status

Preparação do ambiente concluída.

Concluído:

- Estrutura inicial do projeto.
- Configuração do ambiente.
- Padronização de código.
- Configuração de qualidade.
- Configuração de formatação.
- Configuração da IDE.
- Definições arquiteturais iniciais.

Próximo marco:

- Implementação da infraestrutura base da aplicação.
- Desenvolvimento do módulo `config.js`.
