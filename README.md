# Bíblia Sagrada

Este é um aplicativo da Bíblia Sagrada desenvolvido por **Luan Soares**. Para entrar em contato com o desenvolvedor, você pode usar o [WhatsApp](https://wa.me/5583993577540).

## Informações e Funcionalidades do Aplicativo

O aplicativo da Bíblia Sagrada oferece várias funcionalidades úteis, incluindo:

- Pesquisa de textos bíblicos com palavra destacada.
- Capacidade de salvar versículos.
- Seleção fácil de versículos.
- Navegação rápida para o próximo e o versículo anterior.
- Opções de escolha de fontes e seu tamanho.
- Tema claro, escuro e clássico para personalização.
- Exportar e importar preferências.
- Retorno automático para o último livro e/ou capítulo visto.
- Versículo do dia.
- Progressive Web Apps (PWA) com aviso de nova versão e botão "Atualizar".
- Localizador de livros, com lista ou grade.
- Endereço próprio para cada passagem (ex.: `/bible/joao/3/16`), pronto para compartilhar.
- Arrastar para os lados troca de capítulo.
- Textos carregados por livro: abrir um capítulo baixa só o livro dele.
- "Continuar lendo" na tela inicial.
- Marcações com cores e anotações nos versículos.
- Comparação de um versículo nas cinco versões.
- Leitura do capítulo em voz alta.
- Versículo do dia como imagem para compartilhar.
- Download das versões para ler sem internet.
- Texto corrido, justificado e espaçamento ajustável.
- Busca sem diferenciar acentos, com filtro por testamento.
- Marcações de cada tradução exibidas corretamente; cópia apenas do texto.

## App Android

A pasta `android/` tem o aplicativo Android. Ele mostra o mesmo app web, embutido no APK (funciona sem internet), e acrescenta o que o navegador não permite:

- Narração com o app fora da tela ou o celular bloqueado, com controles na notificação, na tela bloqueada e nos fones.
- Versículo do dia nas notificações, 3 vezes ao dia em horários variados, até você ler.
- Lembrete da sequência de leitura no horário escolhido, pelo próprio Android.
- Opção de manter a tela ligada.

Para gerar o APK são necessários o JDK 17 e o SDK do Android (API 35):

```bash
npm run generate
npm run android:assets
cd android
./gradlew assembleDebug
```

O arquivo fica em `android/app/build/outputs/apk/debug/`.

No Android, o botão de instalar do site baixa o `biblia-sagrada.apk` da última release do GitHub. Para publicar uma versão, gere com `./gradlew assembleRelease` (a chave de assinatura é indicada em `android/keystore.properties`, fora do git, com `storeFile`, `storePassword`, `keyAlias` e `keyPassword`) e anexe o APK à release com esse nome. A tag precisa ser a versão do `package.json` (`v4.2.0`): é por ela que o app instalado avisa que há atualização.

## Versões

O aplicativo possui as versões:

- ACF (Almeida Corrigida Fiel)
- ARA (Almeida Revista e Atualizada)
- NAA (Nova Almeida Atualizada)
- NTLH (Nova Tradução na Linguagem de Hoje)
- NVI (Nova Versão Internacional)

## Frameworks Utilizados

O aplicativo foi desenvolvido utilizando os seguintes frameworks:

- [Nuxt 4](https://nuxt.com/): Framework Vue.js (Vue 3) para aplicativos web modernos.
- [Pinia](https://pinia.vuejs.org/): Gerenciamento de estado.
- [Vite PWA](https://vite-pwa-org.netlify.app/): Suporte a PWA e atualizações.
- [Tailwind CSS](https://tailwindcss.com/): Um framework CSS utilitário que facilita a estilização do aplicativo.

## Contribuição

Se você sentir vontade de contribuir com o desenvolvimento deste aplicativo, ficaremos gratos! Você pode ajudar de várias maneiras, incluindo:

- **Desenvolvimento**: Você pode adicionar novos recursos, corrigir bugs ou melhorar a interface do usuário.
- **Testes**: Teste o aplicativo em diferentes cenários e relate problemas.
- **Documentação**: Melhore a documentação do projeto.
- **Feedback**: Compartilhe suas ideias e sugestões para tornar o aplicativo ainda melhor.

## Configuração do Cliente

Para configurar o cliente do aplicativo, siga os passos abaixo:

```bash
# Instale as dependências
$ npm install

# Inicie o servidor de desenvolvimento com atualização ao vivo em http://localhost:3000
$ npm run dev

# Para compilar e lançar o aplicativo em produção, execute os seguintes comandos
$ npm run build
$ npm run start

# Para gerar um projeto estático
$ npm run generate
```

## Desenvolvimento

```bash
npm install
npm run dev       # servidor local
npm test          # testes (marcações das versões, dados e endereços)
npm run generate  # build estático (o mesmo que a Vercel roda)
```
