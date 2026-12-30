const lessons = [
  {title:"O que é Bitcoin?",time:"8 min",body:`
    <p>Bitcoin é uma forma de dinheiro digital que funciona em uma rede aberta, sem depender de um banco central para autorizar cada transferência. As regras são verificadas por participantes distribuídos pelo mundo.</p>
    <h3>Uma rede, não uma empresa</h3><p>O Bitcoin combina software, criptografia e uma rede de computadores. As transações são agrupadas em blocos e registradas em uma sequência pública chamada blockchain.</p>
    <h3>Oferta limitada</h3><p>O protocolo estabelece um limite máximo de 21 milhões de bitcoins. Cada bitcoin pode ser dividido em 100 milhões de unidades menores, chamadas satoshis.</p>
    <div class="callout">Ideia principal: Bitcoin é uma rede monetária digital com regras públicas. Isso não significa que seu preço seja estável ou que o investimento seja livre de riscos.</div>
    <h3>Por que o preço muda?</h3><p>O preço é influenciado por oferta e procura, liquidez, expectativas, notícias, condições econômicas e comportamento dos participantes do mercado.</p>`},
  {title:"Como ler o mercado",time:"10 min",body:`
    <p>Um gráfico mostra como o preço mudou ao longo do tempo. Antes de tentar prever movimentos, aprenda a observar o que ele realmente mostra.</p>
    <h3>Candles (velas)</h3><p>Cada candle representa um período e mostra preço de abertura, fechamento, máxima e mínima. A cor costuma indicar se o fechamento ficou acima ou abaixo da abertura.</p>
    <h3>Tendência e volume</h3><ul><li><b>Alta:</b> o preço forma, em geral, máximas e mínimas ascendentes.</li><li><b>Baixa:</b> o preço forma, em geral, máximas e mínimas descendentes.</li><li><b>Lateralização:</b> o preço oscila em uma faixa.</li><li><b>Volume:</b> indica quanto foi negociado no período, mas não prevê sozinho a direção.</li></ul>
    <h3>Suporte e resistência</h3><p>São regiões em que o preço já encontrou interesse comprador ou vendedor. Não são barreiras garantidas: podem ser rompidas.</p>
    <div class="callout">Use mais de um período gráfico e evite tomar decisões com base em uma única vela ou indicador.</div>`},
  {title:"Compras e oportunidades",time:"9 min",body:`
    <p>Uma queda de preço não é automaticamente uma oportunidade. Pode ser uma correção temporária ou parte de uma tendência de baixa mais longa.</p>
    <h3>Comprar aos poucos</h3><p>Dividir um valor planejado em compras menores, feitas ao longo do tempo, reduz a dependência de acertar um único ponto de entrada. Isso não elimina o risco de perda.</p>
    <h3>Antes de comprar, pergunte:</h3><ul><li>Esse dinheiro pode ficar investido por bastante tempo?</li><li>Tenho uma reserva para imprevistos?</li><li>Entendo que o preço pode cair muito?</li><li>Considerei taxas, spread e segurança da plataforma?</li></ul>
    <h3>Não tente adivinhar o fundo</h3><p>Ninguém sabe com certeza qual será o menor preço. Indicadores e regiões de suporte podem ajudar a organizar uma análise, mas não garantem recuperação.</p>
    <div class="callout">Nunca use dinheiro emprestado ou essencial para despesas em uma aposta de mercado.</div>`},
  {title:"Vendas e controle de risco",time:"9 min",body:`
    <p>Uma estratégia precisa pensar tanto na compra quanto na saída. Sem um plano, é fácil deixar a emoção decidir.</p>
    <h3>Defina metas antes</h3><p>Você pode estabelecer faixas de preço ou objetivos de retorno e considerar vendas parciais. Isso pode ajudar a reduzir a pressão de acertar o topo.</p>
    <h3>Entenda o prejuízo</h3><p>Uma ordem stop pode ajudar a limitar uma perda planejada, mas em mercados rápidos a execução pode ocorrer a um preço diferente do esperado. Ela não é uma garantia.</p>
    <h3>Faça as contas</h3><p>Retorno percentual = (valor atual − valor investido) ÷ valor investido × 100. Lembre-se de descontar taxas e spread para estimar o resultado líquido.</p>
    <div class="callout">Lucro não realizado pode desaparecer. Prejuízo também precisa ser tratado com um plano, não com desespero ou vingança contra o mercado.</div>`},
  {title:"Sua estratégia e segurança",time:"12 min",body:`
    <p>Uma estratégia simples começa com limites claros: quanto você pode arriscar, por quanto tempo pretende manter o investimento e em quais condições pretende rever o plano.</p>
    <h3>Orçamento pequeno</h3><p>Com valores pequenos, taxas mínimas e spread podem representar uma parte grande da operação. Compare o custo total antes de comprar ou vender.</p>
    <h3>Segurança básica</h3><ul><li>Use senha única e autenticação em dois fatores.</li><li>Desconfie de links, mensagens privadas e promessas de retorno garantido.</li><li>Nunca compartilhe sua frase de recuperação ou chave privada.</li><li>Confira endereço, rede e valor antes de confirmar uma transferência.</li></ul>
    <h3>Plano escrito</h3><p>Registre seu orçamento, objetivo, prazo, limites de risco e motivos para comprar ou vender. Reavalie com calma, sem transformar cada oscilação em uma emergência.</p>
    <div class="callout">Este curso é educativo e não recomenda comprar Bitcoin. Faça sua própria pesquisa e considere sua situação financeira antes de qualquer decisão.</div>`}
];

const questions = [
  {q:"Qual é a característica central da rede Bitcoin?",o:["É controlada por um único banco central","É uma rede descentralizada com regras públicas","Seu preço é fixado diariamente"],a:1},
  {q:"O que um candle normalmente representa?",o:["Dados de preço em um período","A quantidade máxima de bitcoins","Uma garantia de alta"],a:0},
  {q:"Comprar aos poucos significa:",o:["Garantir lucro","Investir tudo no primeiro preço","Dividir um valor planejado em entradas menores"],a:2},
  {q:"Uma ordem stop:",o:["Garante que não haverá prejuízo","Sempre executa exatamente no preço escolhido","Pode ajudar a limitar perdas, mas não garante preço de execução"],a:2},
  {q:"Qual prática ajuda a proteger seus criptoativos?",o:["Compartilhar a frase de recuperação com suporte","Usar senha única e autenticação em dois fatores","Clicar em links de ofertas recebidos por mensagem"],a:1}
];

const STORAGE_KEY = "academia_bitcoin_progress_v1";
const state = loadState();
let currentLesson = 0;

function loadState(){
  try { const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)); return saved && Array.isArray(saved.completed) ? saved : {completed:[], passed:false, name:""}; }
  catch { return {completed:[], passed:false, name:""}; }
}
function saveState(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function render(){
  const list = document.getElementById("lesson-list");
  list.innerHTML = "";
  lessons.forEach((lesson,index)=>{
    const done = state.completed.includes(index);
    const row = document.createElement("button");
    row.type = "button"; row.className = `lesson-row ${done?"done":""}`; row.style.width="100%"; row.style.textAlign="left"; row.style.background="transparent"; row.style.border="0"; row.style.color="inherit";
    row.innerHTML = `<span class="lesson-number">${done?"✓":String(index+1).padStart(2,"0")}</span><span class="lesson-info"><strong>${lesson.title}</strong><small>${lesson.time} de leitura</small></span><span class="lesson-arrow">↗</span>`;
    row.addEventListener("click",()=>openLesson(index)); list.appendChild(row);
  });
  const count = state.completed.length;
  document.getElementById("progress-label").textContent = `${count} de 5 aulas`;
  document.getElementById("progress-bar").style.width = `${count/5*100}%`;
  const unlocked = count===5;
  document.getElementById("exam-button").disabled = !unlocked;
  document.getElementById("exam-button").textContent = state.passed ? "Ver certificado ↗" : unlocked ? "Iniciar avaliação ↗" : "Continue aprendendo";
  document.getElementById("exam-status").textContent = state.passed ? "Avaliação concluída. Seu certificado está disponível." : unlocked ? "Todas as aulas concluídas. A prova está liberada!" : "Conclua as cinco aulas para liberar a prova.";
}
function hideViews(){["lesson-view","exam-view","certificate-view"].forEach(id=>document.getElementById(id).classList.add("hidden"));document.querySelector(".dashboard").classList.remove("hidden");document.querySelector(".hero").classList.remove("hidden");}
function openLesson(index){
  currentLesson=index; document.querySelector(".dashboard").classList.add("hidden"); document.querySelector(".hero").classList.add("hidden");
  document.getElementById("exam-view").classList.add("hidden"); document.getElementById("certificate-view").classList.add("hidden");
  document.getElementById("lesson-view").classList.remove("hidden");
  document.getElementById("lesson-counter").textContent=`AULA ${String(index+1).padStart(2,"0")} / 05`;
  document.getElementById("lesson-title").textContent=lessons[index].title;
  document.getElementById("lesson-body").innerHTML=lessons[index].body;
  document.getElementById("complete-button").textContent=state.completed.includes(index)?"Aula concluída ✓":"Marcar aula como concluída ✓";
  document.getElementById("complete-button").disabled=state.completed.includes(index);
  document.getElementById("next-button").style.display=index===4?"none":"inline-block";
  window.scrollTo({top:0,behavior:"smooth"});
}
function showHome(){hideViews();render();window.scrollTo({top:0,behavior:"smooth"});}
function openExam(){
  if(state.completed.length!==5)return;
  document.querySelector(".hero").classList.add("hidden");document.querySelector(".dashboard").classList.add("hidden");
  document.getElementById("lesson-view").classList.add("hidden");document.getElementById("certificate-view").classList.add("hidden");
  document.getElementById("exam-view").classList.remove("hidden");
  const area=document.getElementById("questions");area.innerHTML="";
  questions.forEach((q,i)=>{
    const block=document.createElement("fieldset");block.className="question";block.style.border="0";block.innerHTML=`<h3>${i+1}. ${q.q}</h3>`+q.o.map((opt,j)=>`<label class="option"><input type="radio" name="q${i}" value="${j}" required> ${opt}</label>`).join("");
    area.appendChild(block);
  });
  document.getElementById("exam-result").classList.add("hidden");window.scrollTo({top:0,behavior:"smooth"});
}
function showCertificate(){
  document.querySelector(".hero").classList.add("hidden");document.querySelector(".dashboard").classList.add("hidden");
  document.getElementById("lesson-view").classList.add("hidden");document.getElementById("exam-view").classList.add("hidden");
  document.getElementById("certificate-view").classList.remove("hidden");
  document.getElementById("student-name").value=state.name||"";
  updateCertificateName();document.getElementById("certificate-date").textContent=new Date().toLocaleDateString("pt-BR");
  window.scrollTo({top:0,behavior:"smooth"});
}
function updateCertificateName(){const name=state.name.trim()||"Estudante";document.getElementById("certificate-name").textContent=name;}
document.getElementById("back-button").addEventListener("click",showHome);
document.getElementById("exam-back").addEventListener("click",showHome);
document.getElementById("certificate-back").addEventListener("click",showHome);
document.getElementById("complete-button").addEventListener("click",()=>{
  if(!state.completed.includes(currentLesson))state.completed.push(currentLesson);
  state.completed.sort((a,b)=>a-b);saveState();render();
  document.getElementById("complete-button").textContent="Aula concluída ✓";document.getElementById("complete-button").disabled=true;
});
document.getElementById("next-button").addEventListener("click",()=>openLesson(Math.min(currentLesson+1,4)));
document.getElementById("exam-button").addEventListener("click",()=>state.passed?showCertificate():openExam());
document.getElementById("exam-form").addEventListener("submit",event=>{
  event.preventDefault();let score=0;
  questions.forEach((q,i)=>{const selected=document.querySelector(`input[name="q${i}"]:checked`);if(selected&&Number(selected.value)===q.a)score++;});
  const result=document.getElementById("exam-result");result.classList.remove("hidden");
  if(score>=4){state.passed=true;saveState();result.innerHTML=`<strong>APROVADO — ${score}/5 acertos.</strong><br>Mandou bem! Seu certificado foi liberado. <button type="button" id="result-certificate" class="button button-primary" style="margin-top:12px">Ver certificado ↗</button>`;document.getElementById("result-certificate").addEventListener("click",showCertificate);render();}
  else{result.innerHTML=`<strong>${score}/5 acertos.</strong><br>Você precisa de pelo menos 4 acertos. Revise as aulas e tente novamente.`;}
  result.scrollIntoView({behavior:"smooth",block:"center"});
});
document.getElementById("student-name").addEventListener("input",event=>{state.name=event.target.value;saveState();updateCertificateName();});
document.getElementById("print-button").addEventListener("click",()=>window.print());
render();
