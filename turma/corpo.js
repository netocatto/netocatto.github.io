// Jogos com o boneco de corpo inteiro andando (Escape, Nave Dorme): só as figurinhas que têm corpo em turma/corpo (160x190 por quadro) e turma/corpo2 (o dobro).
// Carregar depois de turma/elenco.js. window.JOGAVEIS = essas figurinhas; window.ELENCO passa a ser a mesma lista.
(function (G) {
  var COM = ['rafael', 'marcos', 'diego', 'sergio', 'lucas', 'thiago', 'andre', 'gabriel', 'bruno', 'caio', 'julia', 'carla', 'bia', 'sandra', 'maju', 'livia', 'paty', 'luana', 'nanda', 'duda', 'caramelo', 'bip', 'coruja', 'laranjinha', 'fantasminha'];
  G.JOGAVEIS = G.ELENCO = G.TURMA.filter(function (e) { return COM.indexOf(e[0]) >= 0; });
  G.turmaI = function (b) { return Math.max(0, G.TURMA.map(function (e) { return e[0]; }).indexOf(b)); };      // lugar na folha turma/rostos.webp
  G.turmaPos = function (b) { return (G.turmaI(b) * 100 / (G.TURMA.length - 1)).toFixed(3) + '% 0'; };
})(window);
