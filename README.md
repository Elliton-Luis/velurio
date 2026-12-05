# Velúrio

Protótipo em primeira pessoa de uma sala, com visual retrô de texturas pequenas e serrilhado, inspirado na referência `chaos_democracy/docs/estilo_grafico.md`.
Pelas janelas é possível ver uma floresta densa, postes, a lua e um terreno plano à noite, envoltos em neblina. A porta abre para o exterior. O terreno se repete nas bordas, com árvores instanciadas e transições graduais de detalhe; os postes usam iluminação estática no chão.

## Executar

Requisitos: Node.js e npm.

```bash
npm install
npm run dev
```

Abra o endereço exibido no terminal, clique em **Entrar** e use **WASD**, mouse e espaço. **E** interage com a porta, o sofá e o rádio; **Esc** libera o cursor.

Na mesa há uma espingarda de dois canos e 20 cartuchos separados. Use **E** para pegar a arma e cada cartucho, **R** para carregar até dois, clique para disparar um por vez e segure o botão direito para mirar. Os vidros das janelas e a TV quebram quando atingidos.

Use o machado para derrubar uma árvore e golpeie o tronco caído uma vez para cortá-lo. Aproxime-se e use **E** para carregar até quatro tábuas. Olhe para a porta fechada ou uma janela e pressione **B** para instalar uma tábua; **N** remove uma tábua. Cada abertura aceita três. A criatura pode danificá-las e entrar pela porta ou por uma janela quando a abertura estiver desprotegida.

Dentro da casa, **L** acende ou apaga a luz. A luz acesa atrai a criatura; tiros, árvores derrubadas e a construção também produzem barulho. Junto ao rádio, **V** pega ou solta o aparelho e **T** liga ou desliga a reprodução. O som acompanha o rádio carregado ou deixado no mundo.

Ao interagir com o rádio da sala, ele reproduz uma amostra temporária em inglês com legendas em português, gerada com a voz `en-GB-RyanNeural` do serviço de voz do Microsoft Edge por meio da ferramenta `edge-tts`. O som diminui com a distância. O arquivo local `public/audio/radio_teste.mp3` não precisa de conexão para ser reproduzido. As falas devem ter legendas sincronizadas em português brasileiro; as legendas do rádio ficam em `src/subtitles.js`.

Para verificar a versão de produção: `npm run build`.

## Estilo

O jogo usa Three.js, renderização na escala 0,65 da janela, antialiasing desativado, texturas procedurais 128 × 128, filtro nearest na ampliação, iluminação Lambert e modelos de faces planas. A resolução é relativa à janela, como na referência; não é 480p fixo.
