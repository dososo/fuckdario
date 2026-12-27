import { lang } from './i18n'

// 列按界面的语言顺序排列，每一行在类型检查时强制包含全部十四种语言。
const languages = ['zh-CN','zh-TW','en','ja','ko','fr','de','it','ru','ar','hi','pt','es','th'] as const
const entries = {
  stream: ['玩家弹幕','玩家彈幕','Live comments','みんなのコメント','실시간 댓글','Messages en direct','Live-Kommentare','Commenti in diretta','Комментарии в эфире','تعليقات مباشرة','लाइव टिप्पणियाँ','Comentários ao vivo','Comentarios en vivo','ความคิดเห็นสด'],
  speak: ['吐槽','吐槽','Chat','ひと言','한마디','Écrire','Chat','Scrivi','Чат','اكتب','लिखें','Falar','Hablar','คุย'],
  history: ['历史','歷史','History','履歴','기록','Historique','Verlauf','Storico','Лента','السجل','इतिहास','Histórico','Historial','ประวัติ'],
  prompt: ['来一句？','來一句？','Got a line?','ひと言どう？','한마디 할까요?','Un mot ?','Ein Spruch?','Una battuta?','Есть что сказать?','ما رأيك؟','कुछ कहें?','Manda uma?','¿Algo que decir?','พูดหน่อยไหม?'],
  show: ['显示','顯示','Show','表示','표시','Afficher','Anzeigen','Mostra','Показывать','عرض','दिखाएँ','Mostrar','Mostrar','แสดง'],
  pause: ['暂停','暫停','Pause','一時停止','일시 정지','Pause','Pausieren','Pausa','Пауза','إيقاف مؤقت','रोकें','Pausar','Pausar','พัก'],
  hide: ['隐藏','隱藏','Hide','非表示','숨기기','Masquer','Ausblenden','Nascondi','Скрыть','إخفاء','छिपाएँ','Ocultar','Ocultar','ซ่อน'],
  nickname: ['昵称','暱稱','Nickname','ニックネーム','닉네임','Pseudo','Spitzname','Nome','Псевдоним','الاسم المستعار','उपनाम','Apelido','Apodo','ชื่อเล่น'],
  shuffle: ['换个昵称','換個暱稱','New random name','名前をおまかせ','무작위 이름','Changer de pseudo','Zufallsname','Nome casuale','Случайное имя','اسم عشوائي','नया नाम चुनें','Sortear apelido','Apodo al azar','สุ่มชื่อใหม่'],
  shareRegion: ['公开地区','公開地區','Show region','地域を表示','지역 공개','Afficher ma région','Region anzeigen','Mostra area','Показать регион','عرض المنطقة','क्षेत्र दिखाएँ','Exibir região','Mostrar región','แสดงภูมิภาค'],
  unknown: ['未识别','未識別','Unavailable','不明','확인 불가','Indisponible','Unbekannt','Non disponibile','Не определён','غير متاحة','अज्ञात','Indisponível','No disponible','ไม่ทราบ'],
  hint: ['昵称最多 16 字。地区取自网络或浏览器设置，不代表国籍。','暱稱最多 16 字。地區取自網路或瀏覽器設定，不代表國籍。','Names can be up to 16 characters. Region comes from your network or browser settings and does not indicate nationality.','名前は16文字まで。地域は接続先やブラウザーの設定に基づき、国籍を示すものではありません。','닉네임은 16자까지입니다. 지역은 네트워크나 브라우저 설정에 따라 표시되며 국적과 무관합니다.','Pseudo de 16 caractères maximum. La région dépend du réseau ou du navigateur et ne renseigne pas sur la nationalité.','Name mit bis zu 16 Zeichen. Die Region ergibt sich aus Netzwerk oder Browser und sagt nichts über die Staatsangehörigkeit aus.','Nome di massimo 16 caratteri. La regione dipende dalla rete o dal browser e non indica la nazionalità.','До 16 символов. Регион зависит от сети или настроек браузера и не указывает на гражданство.','الاسم حتى 16 حرفًا. المنطقة من الشبكة أو إعدادات المتصفح ولا تشير إلى الجنسية.','नाम में अधिकतम 16 अक्षर। क्षेत्र नेटवर्क या ब्राउज़र से मिलता है और नागरिकता नहीं बताता।','Nome de até 16 caracteres. A região vem da rede ou do navegador e não indica nacionalidade.','Apodo de hasta 16 caracteres. La región se obtiene de la red o del navegador y no indica la nacionalidad.','ชื่อไม่เกิน 16 ตัวอักษร ภูมิภาคมาจากเครือข่ายหรือเบราว์เซอร์ ไม่ได้บอกสัญชาติ'],
  unblock: ['取消本机屏蔽','取消本機封鎖','Unhide all on this device','端末の非表示をすべて解除','이 기기의 차단 해제','Tout réafficher sur cet appareil','Lokal Verborgenes anzeigen','Mostra tutto su questo dispositivo','Снять локальные блокировки','إلغاء الإخفاء على الجهاز','इस डिवाइस पर सभी दिखाएँ','Mostrar tudo neste aparelho','Mostrar todo en este dispositivo','เลิกซ่อนทั้งหมดในอุปกรณ์นี้'],
  title: ['吐槽记录','吐槽紀錄','Chat history','コメント履歴','댓글 기록','Historique du chat','Chatverlauf','Cronologia','История чата','سجل التعليقات','चैट इतिहास','Histórico do chat','Historial del chat','ประวัติแชต'],
  back: ['返回','返回','Back','戻る','뒤로','Retour','Zurück','Indietro','Назад','رجوع','वापस','Voltar','Volver','กลับ'],
  search: ['搜一句话','搜尋留言','Search chat','コメント検索','댓글 검색','Rechercher','Suchen','Cerca','Поиск','بحث','खोजें','Buscar','Buscar','ค้นหา'],
  all: ['全部地区','所有地區','All regions','全地域','전체 지역','Toutes régions','Alle Regionen','Tutte le aree','Все регионы','كل المناطق','सभी क्षेत्र','Todas as regiões','Todas las regiones','ทุกภูมิภาค'],
  absent: ['无地区','無地區','No region','地域なし','지역 없음','Sans région','Ohne Region','Senza area','Без региона','بلا منطقة','क्षेत्र नहीं','Sem região','Sin región','ไม่มีภูมิภาค'],
  world: ['各地区发言量','各地區發言數','Comments by region','地域別のコメント数','지역별 댓글 수','Messages par région','Beiträge nach Region','Commenti per area','Сообщения по регионам','التعليقات حسب المنطقة','क्षेत्रवार टिप्पणियाँ','Comentários por região','Mensajes por región','จำนวนข้อความแยกตามภูมิภาค'],
  total: ['全站','全站','Total','全体','전체','Total','Gesamt','Totale','Всего','الكل','कुल','Total','Total','ทั้งหมด'],
  matches: ['筛选','篩選','Matches','該当','결과','Résultats','Treffer','Risultati','Найдено','النتائج','परिणाम','Resultados','Resultados','ผลลัพธ์'],
  more: ['更多历史','更多紀錄','Older comments','以前のコメント','이전 댓글','Plus anciens','Ältere Beiträge','Commenti precedenti','Ещё сообщения','تعليقات أقدم','पुरानी टिप्पणियाँ','Mais antigos','Mensajes anteriores','ข้อความก่อนหน้า'],
  empty: ['还没有可见的吐槽','尚無可見留言','No comments to show','表示できるコメントはありません','표시할 댓글이 없어요','Aucun message à afficher','Keine Beiträge sichtbar','Nessun commento da mostrare','Пока нет комментариев','لا توجد تعليقات لعرضها','दिखाने के लिए कोई टिप्पणी नहीं','Nenhum comentário para mostrar','Sin mensajes que mostrar','ไม่มีข้อความให้แสดง'],
  send: ['发送','傳送','Send','送信','보내기','Envoyer','Senden','Invia','Отправить','إرسال','भेजें','Enviar','Enviar','ส่ง'],
  paused: ['弹幕已暂停','彈幕已暫停','Chat paused','一時停止中','댓글 일시 정지','Chat en pause','Chat pausiert','Chat in pausa','Чат на паузе','التعليقات متوقفة','चैट रुकी है','Chat pausado','Chat en pausa','พักแชตอยู่'],
  offline: ['离线 · 仍可游玩','離線 · 仍可遊玩','Offline · Play on','オフラインでも遊べます','오프라인 플레이 중','Jeu hors ligne','Offline spielbar','Gioca offline','Игра без сети','يمكن اللعب دون اتصال','ऑफ़लाइन भी खेलें','Jogue offline','Juega sin conexión','เล่นออฟไลน์ได้'],
  me: ['我','我','Me','自分','나','Moi','Ich','Io','Я','أنا','मैं','Eu','Yo','ฉัน'],
  received: ['我收到附和','我收到附和','My +1s','私に +1','받은 +1','Mes +1','Mein +1','I miei +1','Мне +1','لي +1','मेरे +1','Meus +1','Mis +1','รับ +1'],
  liked: ['已附和','已附和','Agreed','賛同済み','공감함','D’accord','Dafür','Concordo','Согласен','أوافق','सहमत','Apoiei','Apoyado','เห็นด้วย'],
  react: ['附和这条吐槽','附和這則留言','Agree with this comment','このコメントに賛同','이 댓글에 공감','Approuver ce message','Diesem Beitrag zustimmen','Concorda con il commento','Поддержать комментарий','وافق على التعليق','इस टिप्पणी का समर्थन करें','Apoiar o comentário','Apoyar este comentario','เห็นด้วยกับข้อความนี้'],
  votes: ['附和数','附和數','Agreements','賛同数','공감 수','Appuis','Zustimmungen','Consensi','Поддержали','عدد الموافقين','समर्थन','Apoios','Apoyos','จำนวนที่เห็นด้วย'],
  receipt: ['有人附和了你','有人附和了你','Someone agreed!','賛同が届きました','누군가 공감했어요','On te soutient !','Du hast ein +1!','Hai ricevuto +1!','Вас поддержали!','أحدهم يوافقك!','आपको +1 मिला!','Você ganhou +1!','¡Recibiste un +1!','มีคนเห็นด้วยกับคุณ'],
  removal: ['申请删除','申請刪除','Request deletion','削除依頼','삭제 요청','Demander le retrait','Löschung anfragen','Chiedi rimozione','Запросить удаление','اطلب الحذف','हटाने का अनुरोध','Pedir exclusão','Pedir borrado','ขอให้ลบ'],
  requested: ['已申请','已申請','Requested','依頼済み','요청 완료','Demande envoyée','Angefragt','Richiesta inviata','Запрошено','تم الطلب','अनुरोध भेजा','Solicitado','Solicitado','ส่งคำขอแล้ว'],
  report: ['举报','檢舉','Report','通報','신고','Signaler','Melden','Segnala','Пожаловаться','إبلاغ','रिपोर्ट','Denunciar','Denunciar','รายงาน'],
  reported: ['已举报','已檢舉','Reported','通報済み','신고 완료','Signalé','Gemeldet','Segnalato','Жалоба подана','تم الإبلاغ','रिपोर्ट भेजी','Denunciado','Denunciado','รายงานแล้ว'],
  block: ['屏蔽','封鎖','Hide','隠す','숨기기','Masquer','Ausblenden','Nascondi','Скрыть','إخفاء','छिपाएँ','Ocultar','Ocultar','ซ่อน'],
  review: ['已交给管理员复核','已送交管理員複核','Sent for review','管理者に報告しました','관리자에게 전달했어요','Envoyé à la modération','Zur Prüfung gemeldet','Inviato ai moderatori','Отправлено на проверку','أُرسل للمراجعة','समीक्षा के लिए भेज दिया','Enviado para análise','Enviado a moderación','ส่งให้ผู้ดูแลตรวจสอบแล้ว'],
  blocked: ['本机已屏蔽，可在设置中恢复','已在本機封鎖，可於設定中恢復','Hidden here. Undo in Settings.','この端末で非表示にしました。設定で戻せます。','이 기기에서 숨겼어요. 설정에서 복원할 수 있어요.','Masqué ici. Annulation dans les réglages.','Hier ausgeblendet. In den Einstellungen wieder einblenden.','Nascosto qui. Ripristina nelle impostazioni.','Скрыто на устройстве. Вернуть можно в настройках.','أُخفي هنا. يمكنك استعادته من الإعدادات.','यहाँ छिपा दिया। सेटिंग में वापस दिखाएँ।','Ocultado aqui. Reverta nos ajustes.','Oculto aquí. Revierte el cambio en Ajustes.','ซ่อนในอุปกรณ์นี้แล้ว คืนค่าได้ในการตั้งค่า'],
  limit: ['请写 1 到 80 字','請輸入 1 至 80 字','Use 1–80 characters','1〜80文字で入力してください','1~80자로 입력해 주세요','Saisis de 1 à 80 caractères','Bitte 1–80 Zeichen eingeben','Scrivi da 1 a 80 caratteri','Введите от 1 до 80 символов','اكتب من حرف واحد إلى 80 حرفًا','1 से 80 अक्षर लिखें','Use de 1 a 80 caracteres','Escribe de 1 a 80 caracteres','พิมพ์ 1–80 ตัวอักษร'],
  sending: ['待发送…','傳送中…','Sending…','送信中…','보내는 중…','Envoi…','Senden…','Invio…','Отправка…','جارٍ الإرسال…','भेज रहे हैं…','Enviando…','Enviando…','กำลังส่ง…'],
  sent: ['已公开','已公開','Published','公開しました','공개됨','Publié','Veröffentlicht','Pubblicato','Опубликовано','نُشر','प्रकाशित','Publicado','Publicado','เผยแพร่แล้ว'],
  pending: ['待审，通过后公开','待審核，通過後公開','In review. Public once approved.','審査後に公開されます','검토 후 공개돼요','En attente de validation.','Wird nach Prüfung veröffentlicht.','In attesa di approvazione.','Появится после проверки.','قيد المراجعة. سيُنشر عند الموافقة.','समीक्षा के बाद प्रकाशित होगा।','Aguardando aprovação.','Pendiente de aprobación.','รอตรวจสอบก่อนเผยแพร่'],
  retry: ['重试','重試','Retry','再試行','재시도','Réessayer','Erneut','Riprova','Повторить','أعد المحاولة','फिर भेजें','Repetir','Reintentar','ลองใหม่'],
  draft: ['已离线，草稿留在本页','已離線，草稿保留在本頁','Offline. Draft kept on this page.','オフラインです。下書きはこのページに残ります。','오프라인이에요. 초안은 이 페이지에 남아요.','Hors ligne. Brouillon conservé ici.','Offline. Entwurf bleibt auf dieser Seite.','Offline. La bozza resta su questa pagina.','Нет сети. Черновик сохранён на странице.','لا اتصال. المسودة باقية في هذه الصفحة.','ऑफ़लाइन। मसौदा इसी पेज पर रहेगा।','Sem conexão. Rascunho mantido nesta página.','Sin conexión. El borrador se guarda aquí.','ออฟไลน์ เก็บร่างไว้ในหน้านี้'],
  pre: ['审核后公开','審核後公開','Public after review','審査後に公開','검토 후 공개','Publié après validation','Öffentlich nach Prüfung','Pubblico dopo verifica','После проверки','يُنشر بعد المراجعة','समीक्षा के बाद सार्वजनिक','Público após análise','Público tras revisión','เผยแพร่หลังตรวจสอบ'],
  public: ['公开发言','公開留言','Public chat','公開コメント','공개 댓글','Message public','Öffentlicher Chat','Chat pubblica','Открытый чат','تعليق علني','सार्वजनिक चैट','Chat público','Chat público','ข้อความสาธารณะ'],
  fail: ['连接未确认，请重试','連線未確認，請重試','No confirmation. Retry.','未確認です。再試行してください。','확인되지 않았어요. 다시 시도하세요.','Pas de confirmation. Réessaie.','Keine Bestätigung. Erneut versuchen.','Nessuna conferma. Riprova.','Нет ответа. Повторите.','لم يصل تأكيد. حاول مجددًا.','पुष्टि नहीं मिली। फिर कोशिश करें।','Sem confirmação. Tente de novo.','Sin confirmar. Reintenta.','ยังไม่ยืนยัน ลองใหม่อีกครั้ง'],
  slow: ['操作太快或内容重复，稍后再试','操作過快或內容重複，請稍後再試','Too fast or repeated. Try later.','連投か重複です。少しお待ちください。','너무 빠르거나 중복돼요. 잠시 후 시도하세요.','Trop rapide ou en double. Réessaie plus tard.','Zu schnell oder doppelt. Später versuchen.','Troppo veloce o duplicato. Riprova più tardi.','Слишком часто или повтор. Попробуйте позже.','تكرار أو سرعة زائدة. حاول لاحقًا.','बहुत जल्दी या दोहराया गया। बाद में कोशिश करें।','Repetido ou muito rápido. Aguarde.','Repetido o muy rápido. Inténtalo más tarde.','เร็วเกินไปหรือซ้ำ โปรดลองอีกครั้งภายหลัง'],
  safety: ['请去掉个人信息、威胁或骚扰内容','請移除個資、威脅或騷擾內容','Remove personal details, threats or harassment.','個人情報や脅迫、嫌がらせは避けてください。','개인정보, 위협, 괴롭힘을 삭제해 주세요.','Retire les données privées, menaces ou insultes.','Persönliche Daten, Drohungen oder Belästigungen entfernen.','Rimuovi dati personali, minacce o molestie.','Уберите личные данные, угрозы или травлю.','احذف المعلومات الشخصية والتهديدات والإساءة.','निजी जानकारी, धमकी या उत्पीड़न हटाएँ।','Remova dados pessoais, ameaças ou assédio.','Quita datos personales, amenazas o acoso.','นำข้อมูลส่วนตัว คำขู่ และการคุกคามออก'],
  denied: ['无法提交，请检查内容和权限','無法提交，請檢查內容與權限','Check the content and permissions.','内容と権限を確認してください。','내용과 권한을 확인하세요.','Vérifie le contenu et les droits.','Inhalt und Berechtigung prüfen.','Verifica il testo e i permessi.','Проверьте текст и права доступа.','تحقق من المحتوى والأذونات.','सामग्री और अनुमति जाँचें।','Confira o conteúdo e as permissões.','Revisa el contenido y los permisos.','ตรวจสอบเนื้อหาและสิทธิ์'],
  removed: ['这条吐槽已不可用','這則留言已無法使用','Comment unavailable','このコメントは利用できません','이미 사라진 댓글이에요','Message indisponible','Beitrag nicht verfügbar','Commento non disponibile','Комментарий недоступен','التعليق غير متاح','टिप्पणी उपलब्ध नहीं','Comentário indisponível','Mensaje no disponible','ข้อความนี้ไม่พร้อมใช้งาน']
} satisfies Record<string,readonly [string,string,string,string,string,string,string,string,string,string,string,string,string,string]>

export type ChatKey = keyof typeof entries
const column = () => (languages as readonly string[]).indexOf(lang)
export const t = (key: ChatKey) => entries[key][column()]

const names = [
  ['卷毛侦探','月亮煎蛋','逃跑的豆腐','打盹海豹','番茄剑客','墨汁乌龙','躲猫猫侠','忘带眼镜'],
  ['捲毛偵探','月亮煎蛋','逃跑的豆腐','打盹海豹','番茄劍客','墨汁烏龍','躲貓貓俠','忘帶眼鏡'],
  ['Curly Spy','Moon Toast','Tofu Ninja','Sleepy Seal','Tomato Kid','Ink Otter','Shy Tiger','Comet Bean'],
  ['くせ毛探偵','月見たまご','逃げる豆腐','寝ぼけアザラシ','トマト剣士','墨だぬき','猫かくれ','眼鏡わすれ'],
  ['곱슬탐정','달걀왕','도망두부','졸린물개','토마토검객','먹물수달','숨은고양이','안경실종'],
  ['Espion frisé','Œuf lunaire','Tofu ninja','Phoque zen','Tomate pop','Loutre punk','Chat furtif','Haricot fou'],
  ['Lockenspion','Mondei','Tofu-Ninja','Müde Robbe','Tomatenheld','Tintenotter','Tarnkatze','Sternbohne'],
  ['Spia riccia','Uovo lunare','Tofu ninja','Foca zen','Pomodoro pop','Lontra punk','Gatto ninja','Fagiolo rock'],
  ['Сыщик Кудря','Лунный тост','Тофу-ниндзя','Сонный кит','Томат-боец','Клякса','Кот-невидимка','Боб-комета'],
  ['محقق مجعد','بيض القمر','توفو هارب','فقمة نعسانة','ملك الطماطم','حبر طائر','قط خفي','فول فضائي'],
  ['घुँघराला जासूस','चाँद का अंडा','टोफू निंजा','ऊँघती सील','टमाटर वीर','स्याही ऊदबिलाव','छुपी बिल्ली','उड़ता दाना'],
  ['Espião pop','Ovo da Lua','Tofu ninja','Foca zen','Rei tomate','Lontra punk','Gato furtivo','Feijão voador'],
  ['Espía rizado','Huevo lunar','Tofu ninja','Foca zen','Rey tomate','Nutria punk','Gato oculto','Frijol lunar'],
  ['นักสืบผมหยิก','ไข่จันทร์','เต้าหู้หนี','แมวน้ำง่วง','ดาบมะเขือเทศ','นากหมึก','แมวซ่อนตัว','ถั่วอวกาศ']
]
export function randomName(previous = '') {
  const pool = names[column()]
  let value = ''
  do {
    const [i,n] = crypto.getRandomValues(new Uint32Array(2))
    value = pool[i % pool.length] + (10 + n % 90)
  } while (value === previous)
  return value
}
