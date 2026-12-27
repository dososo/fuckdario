// 各页条目与玩法图标顺序一致。
type Row=[string,string]
export type Guide={
 button:string;title:string;close:string
 tabs:[string,string,string]
 pages:[Row[],Row[],Row[]]
}

export const guides:Record<string,Guide>={
 'zh-CN':{
  button:'玩法',title:'玩法说明',close:'关闭玩法说明',tabs:['形态','猪头彩蛋','连招'],
  pages:[
   [
    ['熊猫眼','点镜片，眼睛会闭上，越点越肿。同一片第 4 下碎开，两眼分开算。'],
    ['满头包','点额头或头顶起包。追着同一个包点，它还会变大。'],
    ['小丑脸','点鼻尖，红鼻子会鼓起来、流鼻血。再点左右嘴角，添上漫画血迹。'],
    ['鼓腮帮','连点同一侧脸颊，只肿这一边。各处效果能叠加，点「恢复原貌」清除，连击照算。']
   ],[
    ['交替打两腮','瞄准镜片下方的两腮。左、右、左、右，或从右边开始。4 下为一组，每下间隔不超过 1.5 秒。'],
    ['四组变身','每组升一阶，依次长猪耳、冒猪鼻、鼓大腮、挂金耳环。连打同侧、打偏或超时，只重算当前组。'],
    ['大喷嚏','长出猪鼻后，连续戳猪鼻 3 下，每下间隔不超过 1.5 秒。'],
    ['金币雨','挂上金耳环后，依次点亮双耳，顺序随意。再戳猪鼻，优先出金币雨！']
   ],[
    ['眼冒金星','用巴掌或拖鞋，左右脸交替扇 3 下，间隔不超过 1.5 秒。'],
    ['碎蛋暴击','选脚踹，按住蓄力，松开出脚。瞄准腰带正下方、双膝之间。'],
    ['道具配方 · +50','把面粉撒在蛋黄上，往菜叶上泼墨，或用番茄砸奶油。每组都要对准前一件留下的痕迹。'],
    ['香蕉挂镜 · +50','先用巴掌或拖鞋扇歪眼镜，再把香蕉皮丢到脸上。']
   ]
  ]
 },
 'zh-TW':{
  button:'玩法',title:'玩法說明',close:'關閉玩法說明',tabs:['造型','豬頭彩蛋','連招'],
  pages:[
   [
    ['熊貓眼','點鏡片會閉眼，越點越腫。同一片第 4 下碎開，兩眼分開算。'],
    ['滿頭包','點額頭或頭頂會長包。繼續點同一個包，它還會變大。'],
    ['小丑臉','點鼻尖，鼻子會紅腫、流鼻血。再點左右嘴角，添上漫畫血跡。'],
    ['鼓腮幫','連點同一邊的臉頰，只有那邊會腫。效果可疊加，點「恢復原貌」清除，連擊照算。']
   ],[
    ['左右開弓','瞄準鏡片下方的臉頰。左、右、左、右，也能從右邊開始。4 下為一組，間隔不超過 1.5 秒。'],
    ['四組變身','每組升一階，依序長豬耳、冒豬鼻、鼓大腮、掛金耳環。連打同側、打偏或超時，只重算當前這組。'],
    ['大噴嚏','長出豬鼻後，連戳豬鼻 3 下，每下間隔不超過 1.5 秒。'],
    ['金幣雨','掛上金耳環後，依任意順序點亮兩隻耳朵。再戳一下豬鼻，優先下金幣雨！']
   ],[
    ['眼冒金星','用巴掌或拖鞋左右交替搧臉 3 下，間隔不超過 1.5 秒。'],
    ['碎蛋暴擊','選腳踹，按住蓄力，放開出腳。瞄準腰帶正下方、雙膝之間。'],
    ['道具配方 · +50','在蛋黃上撒麵粉、往菜葉上潑墨，或拿番茄砸奶油。瞄準前一件道具留下的痕跡。'],
    ['香蕉掛鏡 · +50','先用巴掌或拖鞋搧歪眼鏡，再把香蕉皮丟到臉上。']
   ]
  ]
 },
 en:{
  button:'How to play',title:'How to play',close:'Close guide',tabs:['Faces','Pig secrets','Combos'],
  pages:[
   [
    ['Panda eyes','Tap a lens to shut that eye. Keep tapping to puff it up. Each lens breaks on its 4th hit.'],
    ['Bumps','Tap the forehead or crown. Tap the same bump again to make it grow.'],
    ['Clown face','Tap the nose to make it swell, turn red and drip. Tap either corner of the mouth for a cartoon trickle.'],
    ['Puffy cheeks','Tap one cheek repeatedly to puff up just that side. Effects stack. Reset face clears them and keeps your streak.']
   ],[
    ['Switch sides','Aim just below the lenses. Alternate cheeks for 4 hits per set, starting on either side. Leave at most 1.5 s between hits.'],
    ['Four stages','Unlock ears, snout, big cheeks, then gold hoops. Repeat a side, miss or wait too long and only this set resets.'],
    ['Big sneeze','Once the snout appears, tap it 3 times in a row, no more than 1.5 s apart.'],
    ['Coin shower','Got gold hoops? Light up both ears in either order, then tap the snout for coins instead of a sneeze.']
   ],[
    ['Seeing stars','Use Slap or Flip-flop. Alternate cheeks for 3 hits, no more than 1.5 s apart.'],
    ['Low blow','Select Kick. Hold to charge and release to kick. Aim between the knees, right below the belt.'],
    ['Recipes · +50','Throw flour on egg yolk, ink on a leaf or a tomato on pie cream. Aim for the mark the first item left.'],
    ['Banana specs · +50','Tilt the glasses with Slap or Flip-flop, then toss a banana peel at the face.']
   ]
  ]
 },
 ja:{
  button:'遊び方',title:'遊び方',close:'遊び方を閉じる',tabs:['表情','ブタの秘密','コンボ'],
  pages:[
   [
    ['パンダ目','レンズをタップすると片目が閉じ、連打すると腫れる。左右別々に4回目でレンズが割れるよ。'],
    ['たんこぶ','おでこや頭のてっぺんをタップ。同じこぶを狙うと大きくなるよ。'],
    ['ピエロ顔','鼻先をタップすると真っ赤に腫れて鼻血が。左右の口元にもタップで漫画風の血がにじむよ。'],
    ['ぷっくりほっぺ','片方の頬を連打するとその側だけ膨らむ。効果は重ねられるよ。「元の姿に戻す」で連打を残して元通り。']
   ],[
    ['左右交互に','レンズの下の頬を左右交互に4回で1セット。どちらからでもOK。間隔は1.5秒以内。'],
    ['4段階の変身','1セットごとにブタ耳、ブタ鼻、ふっくら頬、金のピアスの順に変身。同じ側の連打、ミス、時間切れは今のセットだけやり直し。'],
    ['大くしゃみ','ブタ鼻が出たら、1.5秒以内の間隔で鼻を3回連続タップ。'],
    ['コインの雨','金のピアスが出たら、左右の耳を好きな順で光らせて、ブタ鼻をタップ。くしゃみよりコインが優先！']
   ],[
    ['目が回る','ビンタかサンダルで左右の頬を交互に3回。間隔は1.5秒以内。'],
    ['急所に直撃','キックを選び、長押しでタメて離す。ベルトの真下、両膝の間を狙おう。'],
    ['道具のコンボ · +50','卵の黄身に小麦粉、菜っ葉に墨汁、パイのクリームにトマト。前の道具の跡を狙ってね。'],
    ['バナナ眼鏡 · +50','ビンタかサンダルで眼鏡を傾けたら、顔にバナナの皮を投げよう。']
   ]
  ]
 },
 ko:{
  button:'게임 방법',title:'게임 방법',close:'게임 방법 닫기',tabs:['표정','돼지의 비밀','콤보'],
  pages:[
   [
    ['판다 눈','안경알을 누르면 그쪽 눈이 감기고 누를수록 부어요. 양쪽 렌즈는 각각 4번째에 깨져요.'],
    ['머리에 혹','이마나 정수리를 눌러 보세요. 같은 혹을 계속 누르면 더 커져요.'],
    ['광대 얼굴','코끝을 누르면 빨갛게 붓고 코피가 나요. 양쪽 입꼬리도 누르면 만화처럼 피가 맺혀요.'],
    ['빵빵한 볼','한쪽 볼만 연타하면 그쪽만 부어요. 효과는 겹칠 수 있어요. ‘원래 모습’을 누르면 연타 기록은 그대로예요.']
   ],[
    ['좌우 번갈아','안경알 아래 양 볼을 번갈아 4번 맞히면 한 세트예요. 어느 쪽부터든 1.5초 이내 간격으로 맞히세요.'],
    ['4단계 변신','세트마다 돼지 귀, 돼지 코, 빵빵한 볼, 금귀걸이가 차례로 생겨요. 같은 쪽을 연타하거나 빗맞히거나 늦으면 그 세트만 다시 시작해요.'],
    ['재채기','돼지 코가 나오면 1.5초 이내 간격으로 코를 연속 3번 누르세요.'],
    ['동전 비','금귀걸이가 보이면 순서에 상관없이 양쪽 귀에 불을 켠 뒤 돼지 코를 누르세요. 재채기 대신 동전이 쏟아져요.']
   ],[
    ['별이 빙글빙글','따귀나 슬리퍼로 양 볼을 1.5초 이내 간격으로 번갈아 3번 때리세요.'],
    ['급소 명중','발차기를 고르고 길게 눌러 힘을 모았다가 놓으세요. 허리띠 바로 아래 양 무릎 사이를 노리세요.'],
    ['도구 조합 · +50','달걀노른자 위에 밀가루, 잎사귀 위에 먹물, 파이 크림 위에 토마토를 던지세요.'],
    ['바나나 안경 · +50','따귀나 슬리퍼로 안경을 기울인 뒤 얼굴에 바나나 껍질을 던지세요.']
   ]
  ]
 },
 fr:{
  button:'Règles',title:'Comment jouer',close:'Fermer le guide',tabs:['Visage','Secrets du cochon','Combos'],
  pages:[
   [
    ['Yeux de panda','Touche un verre pour fermer l’œil. Insiste pour le faire gonfler. Chaque verre casse au 4ᵉ coup.'],
    ['Bosses','Touche le front ou le sommet du crâne. Vise la même bosse pour la faire grossir.'],
    ['Tête de clown','Touche le nez pour le faire rougir, gonfler et saigner. Touche les coins de la bouche pour ajouter des filets rouges.'],
    ['Joues gonflées','Insiste sur une joue pour la gonfler seule. Les effets se cumulent. « Visage initial » les efface sans casser la série.']
   ],[
    ['Change de côté','Sous les lunettes, alterne les joues 4 fois par série. Commence du côté de ton choix. Laisse au plus 1,5 s entre les coups.'],
    ['Quatre étapes','Oreilles, groin, grosses joues puis anneaux en or. Même côté, coup raté ou retard ? Seule la série en cours repart de zéro.'],
    ['Atchoum !','Dès que le groin apparaît, touche-le 3 fois de suite, à 1,5 s d’intervalle maximum.'],
    ['Pluie de pièces','Une fois les anneaux en or apparus, allume les deux oreilles dans l’ordre de ton choix, puis touche le groin. Des pièces au lieu d’un éternuement !']
   ],[
    ['Des étoiles','Avec Gifle ou Tong, alterne les joues sur 3 coups espacés de 1,5 s maximum.'],
    ['Coup bas','Choisis Coup de pied. Maintiens pour charger, puis relâche. Vise entre les genoux, juste sous la ceinture.'],
    ['Recettes · +50','Vise le jaune d’œuf avec la farine, la feuille avec l’encre ou la crème de la tarte avec la tomate.'],
    ['Peau de banane · +50','Fais pencher les lunettes avec une gifle ou une tong. Lance ensuite la peau de banane au visage.']
   ]
  ]
 },
 de:{
  button:'Anleitung',title:'Spielanleitung',close:'Anleitung schließen',tabs:['Gesicht','Schweinetricks','Kombos'],
  pages:[
   [
    ['Pandaaugen','Tippe auf ein Brillenglas. Das Auge geht zu und schwillt mit jedem Treffer an. Jedes Glas bricht beim 4. Treffer.'],
    ['Beulen','Tippe auf die Stirn oder oben auf den Kopf. Triff dieselbe Beule erneut, damit sie wächst.'],
    ['Clownsgesicht','Tippe auf die Nasenspitze. Die Nase wird dick, rot und blutet. Tippe für rote Tropfen auf die Mundwinkel.'],
    ['Dicke Backen','Triff nur eine Wange, damit nur sie anschwillt. Effekte lassen sich kombinieren. „Gesicht heilen“ löscht sie und erhält die Serie.']
   ],[
    ['Seitenwechsel','Triff abwechselnd beide Wangen unter der Brille. 4 Treffer pro Runde, höchstens 1,5 s Abstand. Die Startseite ist egal.'],
    ['Vier Stufen','Erst Ohren, dann Rüssel, dicke Backen und Goldringe. Gleiche Seite, daneben oder zu spät? Nur die aktuelle Runde beginnt neu.'],
    ['Hatschi!','Sobald der Rüssel da ist, tippe 3-mal hintereinander darauf. Höchstens 1,5 s Abstand.'],
    ['Münzregen','Sobald die goldenen Ohrringe da sind, bring beide Ohren in beliebiger Reihenfolge zum Leuchten. Tippe auf den Rüssel für Münzen statt Niesen.']
   ],[
    ['Sternchen sehen','Triff mit Klaps oder Flipflop 3-mal abwechselnd die Wangen. Höchstens 1,5 s Abstand.'],
    ['Tiefschlag','Wähle Kick. Halte zum Aufladen gedrückt und lass los. Ziele zwischen die Knie, direkt unter den Gürtel.'],
    ['Rezepte · +50','Wirf Mehl auf das Eigelb, Tinte auf das Blatt oder eine Tomate auf die Tortencreme.'],
    ['Bananenbrille · +50','Ein Klaps oder Flipflop rückt die Brille schief. Wirf dann die Bananenschale ins Gesicht.']
   ]
  ]
 },
 it:{
  button:'Guida',title:'Come si gioca',close:'Chiudi la guida',tabs:['Viso','Segreti del maiale','Combo'],
  pages:[
   [
    ['Occhi da panda','Tocca una lente per far chiudere l’occhio. Insisti per farlo gonfiare. Ogni lente si rompe al 4° colpo.'],
    ['Bernoccoli','Tocca la fronte o la cima della testa. Colpisci di nuovo lo stesso bernoccolo per farlo crescere.'],
    ['Faccia da clown','Tocca il naso per farlo gonfiare, arrossire e sanguinare. Tocca gli angoli della bocca per aggiungere gocce rosse.'],
    ['Guance gonfie','Insisti su una guancia per gonfiare solo quella. Gli effetti si sommano. «Ripristina viso» li cancella e salva la serie.']
   ],[
    ['Cambia lato','Mira alle guance sotto gli occhiali. Alterna i lati per 4 colpi, iniziando da dove vuoi. Massimo 1,5 s tra i colpi.'],
    ['Quattro fasi','Orecchie, grugno, guance enormi e cerchi d’oro. Se ripeti il lato, manchi il colpo o tardi, riparti solo dalla serie in corso.'],
    ['Etciù!','Appena spunta il grugno, toccalo 3 volte di fila a non più di 1,5 s di distanza.'],
    ['Pioggia di monete','Quando spuntano i cerchi d’oro, accendi entrambe le orecchie nell’ordine che vuoi, poi tocca il grugno. Monete al posto dello starnuto!']
   ],[
    ['Vede le stelle','Usa Sberla o Ciabatta. Alterna le guance per 3 colpi, con al massimo 1,5 s tra i colpi.'],
    ['Colpo basso','Scegli Calcio. Tieni premuto per caricare, poi rilascia. Mira tra le ginocchia, appena sotto la cintura.'],
    ['Ricette · +50','Lancia la farina sul tuorlo, la china sulla foglia o il pomodoro sulla crema della torta.'],
    ['Occhiali alla banana · +50','Inclina gli occhiali con una sberla o una ciabatta. Poi lancia la buccia di banana in faccia.']
   ]
  ]
 },
 ru:{
  button:'Правила',title:'Как играть',close:'Закрыть правила',tabs:['Лицо','Секреты свинки','Комбо'],
  pages:[
   [
    ['Глаза панды','Нажми на линзу, и глаз закроется. Повторные удары вызывают отёк. Каждая линза разбивается на 4-м ударе.'],
    ['Шишки','Нажми на лоб или макушку. Бей по той же шишке, чтобы она росла.'],
    ['Лицо клоуна','Нажми на нос, чтобы он покраснел, распух и закровил. Нажми на уголки рта, чтобы добавить красные капли.'],
    ['Пухлые щёки','Бей по одной щеке, и распухнет только она. Эффекты сочетаются. «Вернуть вид» убирает их, сохраняя серию.']
   ],[
    ['Меняй сторону','Бей по щекам под очками, чередуя стороны. По 4 удара за подход с паузой до 1,5 с. Начни с любой стороны.'],
    ['Четыре этапа','Ушки, пятачок, толстые щёки, золотые серьги. Повтор стороны, промах или долгая пауза сбрасывают только текущий подход.'],
    ['Апчхи!','Когда появится пятачок, нажми на него 3 раза подряд с интервалом до 1,5 с.'],
    ['Дождь из монет','Когда появятся золотые серьги, зажги оба уха в любом порядке, затем нажми на пятачок. Вместо чиха посыплются монеты.']
   ],[
    ['Звёздочки','Выбери «Шлёпок» или «Тапок». Ударь 3 раза, чередуя щёки с интервалом до 1,5 с.'],
    ['Удар ниже пояса','Выбери «Пинок». Зажми для размаха и отпусти. Целься между коленями прямо под ремнём.'],
    ['Рецепты · +50','Брось муку на желток, плесни тушью на лист или попади томатом в крем от торта.'],
    ['Банан на очках · +50','Сбей очки набок шлепком или тапком. Затем брось банановую кожуру в лицо.']
   ]
  ]
 },
 ar:{
  button:'طريقة اللعب',title:'طريقة اللعب',close:'إغلاق الدليل',tabs:['الوجه','أسرار الخنزير','الحركات'],
  pages:[
   [
    ['عينا الباندا','المس العدسة فتُغلق العين وتنتفخ مع تكرار اللمس. تنكسر كل عدسة عند الضربة الرابعة.'],
    ['نتوءات الرأس','المس الجبهة أو أعلى الرأس. كرّر اللمس على النتوء نفسه ليكبر.'],
    ['وجه المهرّج','المس طرف الأنف ليحمرّ وينتفخ وينزف. المس زاويتي الفم لإضافة قطرات حمراء.'],
    ['خدّان منتفخان','كرّر الضرب على خدّ واحد لينتفخ وحده. تتراكم التأثيرات ويزيلها زر «استعادة المظهر» مع حفظ التتابع.']
   ],[
    ['بدّل الجانبين','استهدف الخدّين تحت النظارة بالتناوب. ابدأ من أي جهة واضرب ٤ مرات بفاصل لا يتجاوز ١٫٥ ثانية.'],
    ['أربع مراحل','تظهر الأذنان ثم الخطم ثم الخدّان الكبيران ثم القرطان الذهبيان. تكرار الجانب أو الخطأ أو التأخر يعيد المجموعة الحالية فقط.'],
    ['عطسة كبيرة','عند ظهور الخطم، المسه ٣ مرات متتالية بفاصل لا يتجاوز ١٫٥ ثانية.'],
    ['مطر العملات','عند ظهور القرطين الذهبيين، أضئ الأذنين بأي ترتيب ثم المس الخطم لتمطر العملات بدل العطسة.']
   ],[
    ['نجوم تدور','اختر صفعة أو شبشب واضرب الخدّين بالتناوب ٣ مرات بفاصل لا يتجاوز ١٫٥ ثانية.'],
    ['ضربة تحت الحزام','اختر ركلة. اضغط مطولًا لشحنها ثم ارفع إصبعك. استهدف ما بين الركبتين تحت الحزام مباشرة.'],
    ['وصفات · ‎+50','ارمِ الدقيق على صفار البيض أو الحبر على الورقة أو الطماطم على كريمة الفطيرة.'],
    ['قشرة موز · ‎+50','أمِل النظارة بصفعة أو شبشب ثم ارمِ قشرة الموز على الوجه.']
   ]
  ]
 },
 hi:{
  button:'कैसे खेलें',title:'कैसे खेलें',close:'गाइड बंद करें',tabs:['चेहरा','सूअर के राज़','कॉम्बो'],
  pages:[
   [
    ['पांडा की आँखें','चश्मे के शीशे पर टैप करो। उस तरफ़ की आँख बंद होगी और बार-बार टैप करने पर सूजेगी। हर शीशा चौथी चोट पर टूटता है।'],
    ['सिर पर गूमड़','माथे या सिर के ऊपरी हिस्से पर टैप करो। उसी गूमड़ पर फिर से टैप करोगे तो वह और बड़ा होगा।'],
    ['जोकर का चेहरा','नाक पर टैप करो। नाक लाल होकर सूजेगी और खून बहेगा। होंठों के दोनों कोनों पर टैप करके लाल बूँदें जोड़ो।'],
    ['फूले गाल','एक ही गाल पर बार-बार टैप करो तो बस वही फूलेगा। सारे असर एक साथ दिख सकते हैं। “चेहरा ठीक करें” से असर हटेंगे और सिलसिला जारी रहेगा।']
   ],[
    ['बारी-बारी से','चश्मे के नीचे दोनों गालों पर बारी-बारी से 4 वार करो। किसी भी तरफ़ से शुरू करो। दो वार के बीच ज़्यादा से ज़्यादा 1.5 सेकंड का अंतर रखो।'],
    ['चार पड़ाव','हर सेट पर पहले कान, फिर थूथन, फूले गाल और आख़िर में सोने की बालियाँ मिलेंगी। गाल न बदलने, चूकने या देर करने पर बस मौजूदा सेट दोहराओ।'],
    ['ज़ोर की छींक','थूथन निकलते ही उस पर लगातार 3 बार टैप करो। बीच का अंतर 1.5 सेकंड से ज़्यादा न हो।'],
    ['सिक्कों की बारिश','सोने की बालियाँ दिखें तो दोनों कान किसी भी क्रम में चमकाओ। फिर थूथन दबाओ। छींक की जगह सिक्के बरसेंगे।']
   ],[
    ['घूमते तारे','थप्पड़ या चप्पल से गाल बदलकर 3 वार करो। दो वार के बीच 1.5 सेकंड से ज़्यादा देर न करो।'],
    ['कमर के नीचे वार','लात चुनो। ज़ोर लगाने के लिए दबाए रखो और फिर छोड़ो। बेल्ट के ठीक नीचे दोनों घुटनों के बीच निशाना लगाओ।'],
    ['नुस्खे · +50','अंडे की ज़र्दी पर आटा, पत्ते पर स्याही या पाई की क्रीम पर टमाटर फेंको।'],
    ['केले का छिलका · +50','थप्पड़ या चप्पल से चश्मा टेढ़ा करो। फिर चेहरे पर केले का छिलका फेंको।']
   ]
  ]
 },
 pt:{
  button:'Como jogar',title:'Como jogar',close:'Fechar guia',tabs:['Rosto','Segredos do porco','Combos'],
  pages:[
   [
    ['Olhos de panda','Toque na lente para fechar o olho. Quanto mais tocar, mais ele incha. Cada lente quebra no 4º golpe.'],
    ['Galos na cabeça','Toque na testa ou no alto da cabeça. Acerte o mesmo galo de novo para fazê-lo crescer.'],
    ['Cara de palhaço','Toque no nariz para ele inchar, ficar vermelho e sangrar. Toque nos cantos da boca para deixar gotas vermelhas.'],
    ['Bochechas inchadas','Acerte só uma bochecha para inchar apenas aquele lado. Os efeitos se acumulam. “Restaurar rosto” limpa tudo e mantém o combo.']
   ],[
    ['Alterne os lados','Mire nas bochechas abaixo dos óculos. Alterne os lados por 4 golpes, começando por qualquer um. Intervalo máximo de 1,5 s.'],
    ['Quatro etapas','Cada série traz orelhas, focinho, bochechões ou argolas de ouro, nessa ordem. Repetir o lado, errar ou demorar reinicia só a série atual.'],
    ['Atchim!','Quando surgir o focinho, toque nele 3 vezes seguidas com intervalo máximo de 1,5 s.'],
    ['Chuva de moedas','Com as argolas de ouro, acenda as duas orelhas em qualquer ordem. Toque no focinho para trocar o espirro por moedas.']
   ],[
    ['Vendo estrelas','Use Tapa ou Chinelo. Alterne as bochechas por 3 golpes com intervalo máximo de 1,5 s.'],
    ['Golpe baixo','Escolha Chute. Segure para carregar e solte para chutar. Mire entre os joelhos, logo abaixo do cinto.'],
    ['Receitas · +50','Jogue farinha na gema do ovo, tinta na folha ou tomate no creme da torta.'],
    ['Óculos de banana · +50','Entorte os óculos com um tapa ou uma chinelada. Depois jogue a casca de banana no rosto.']
   ]
  ]
 },
 es:{
  button:'Cómo jugar',title:'Cómo jugar',close:'Cerrar guía',tabs:['Cara','Secretos del cerdo','Combos'],
  pages:[
   [
    ['Ojos de panda','Toca un cristal para cerrar ese ojo. Sigue tocando para que se hinche. Cada cristal se rompe al 4.º golpe.'],
    ['Chichones','Toca la frente o la coronilla. Dale otra vez al mismo chichón para que crezca.'],
    ['Cara de payaso','Toca la nariz para que se hinche, se ponga roja y sangre. Toca las comisuras de la boca para añadir gotas rojas.'],
    ['Mejillas hinchadas','Si repites en una mejilla, solo se hincha esa. Los efectos se acumulan. «Restaurar cara» los borra y mantiene la racha.']
   ],[
    ['Cambia de lado','Apunta debajo de las gafas y alterna las mejillas. Da 4 golpes por tanda, con un máximo de 1,5 s entre ellos. Empieza por cualquier lado.'],
    ['Cuatro fases','Primero orejas, luego hocico, mofletes y aros de oro. Si repites lado, fallas o tardas, solo reinicias la tanda actual.'],
    ['¡Achís!','Cuando aparezca el hocico, tócalo 3 veces seguidas con un máximo de 1,5 s entre toques.'],
    ['Lluvia de monedas','Cuando tenga los aros de oro, enciende las dos orejas en cualquier orden y toca el hocico. ¡Caerán monedas en vez de un estornudo!']
   ],[
    ['Ver las estrellas','Usa Bofetón o Chancla. Alterna las mejillas durante 3 golpes con un máximo de 1,5 s entre ellos.'],
    ['Golpe bajo','Elige Patada. Mantén pulsado para cargar y suelta para patear. Apunta entre las rodillas, justo debajo del cinturón.'],
    ['Recetas · +50','Lanza harina sobre la yema, tinta sobre la hoja o un tomate sobre la crema de la tarta.'],
    ['Gafas de plátano · +50','Tuerce las gafas con un bofetón o una chancla. Luego lanza la cáscara de plátano a la cara.']
   ]
  ]
 },
 th:{
  button:'วิธีเล่น',title:'วิธีเล่น',close:'ปิดคู่มือ',tabs:['ใบหน้า','ความลับหมู','คอมโบ'],
  pages:[
   [
    ['ตาแพนด้า','แตะเลนส์แล้วตาข้างนั้นจะปิด ยิ่งแตะยิ่งบวม เลนส์แต่ละข้างจะแตกเมื่อโดนครบ 4 ครั้ง'],
    ['หัวปูด','แตะหน้าผากหรือกลางกระหม่อม แตะซ้ำที่ตุ่มเดิมเพื่อให้ปูดขึ้นอีก'],
    ['หน้าตัวตลก','แตะปลายจมูกให้บวมแดงและมีเลือดกำเดา แตะมุมปากทั้งสองข้างเพื่อเพิ่มรอยเลือดแบบการ์ตูน'],
    ['แก้มป่อง','แตะแก้มข้างเดิมรัว ๆ จะบวมแค่ข้างนั้น เอฟเฟกต์ซ้อนกันได้ กด “คืนสภาพเดิม” เพื่อล้างเอฟเฟกต์โดยไม่เสียคอมโบ']
   ],[
    ['สลับซ้ายขวา','เล็งแก้มใต้แว่น สลับข้างให้ครบชุดละ 4 ครั้ง เริ่มข้างไหนก็ได้ แต่ละครั้งห่างกันไม่เกิน 1.5 วินาที'],
    ['แปลงร่าง 4 ขั้น','แต่ละชุดจะได้หูหมู จมูกหมู แก้มโต แล้วจึงได้ต่างหูทอง ถ้าซ้ำข้างเดิม พลาด หรือช้าไป จะเริ่มใหม่เฉพาะชุดนี้'],
    ['ฮัดเช้ย!','พอจมูกหมูโผล่ ให้แตะจมูกติดกัน 3 ครั้ง ห่างกันไม่เกิน 1.5 วินาที'],
    ['ฝนเหรียญ','พอมีต่างหูทอง แตะหูให้สว่างทั้งสองข้าง จะเริ่มข้างไหนก็ได้ แล้วแตะจมูกหมู เหรียญจะโปรยลงมาแทนการจาม']
   ],[
    ['ดาวหมุนรอบหัว','ใช้ตบหรือรองเท้าแตะตีแก้มสลับข้าง 3 ครั้ง ห่างกันไม่เกิน 1.5 วินาที'],
    ['โดนจุดสำคัญ','เลือกเตะ กดค้างเพื่อชาร์จแล้วปล่อยเพื่อเตะ เล็งตรงกลางระหว่างเข่าใต้เข็มขัด'],
    ['สูตรลับ · +50','โยนแป้งใส่ไข่แดง สาดหมึกใส่ใบผัก หรือปามะเขือเทศใส่ครีมบนพาย'],
    ['แว่นกล้วย · +50','ตบหน้าหรือใช้รองเท้าแตะตีให้แว่นเอียง แล้วโยนเปลือกกล้วยใส่หน้า']
   ]
  ]
 }
}
