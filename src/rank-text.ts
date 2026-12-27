import {lang} from './i18n'

const zh = {
 title:'全球连击榜',open:'打开全球连击榜',top:'全球前 50',rank:'名次',player:'玩家',best:'最高连击',me:'我的排名',
 unranked:'暂无排名',empty:'还没有人上榜',join:'加入全球榜',leave:'退出并删除',confirm:'确认退出',cancel:'取消',
 refresh:'刷新',sync:'更新上榜资料',settings:'修改昵称和地区显示',
 privacy:'加入后上传命中节奏供核验，公开昵称、可选旗帜和最高连击。退出或本浏览器匿名会话到期（最长 30 天）后删除榜单记录。请勿用真名。',
 rule:'仅计加入后的联网连击。1.5 秒内续连，同分并列。',
 loading:'正在加载…',offline:'榜单暂时离线，仍可本地游玩。',safety:'请换个昵称，避免使用联系方式等个人信息。',
 slow:'操作太频繁，请稍后再试。',denied:'无法完成操作，请刷新重试。',connecting:'正在连接…',ready:'已开启计榜',
 limited:'本次连击未通过核验，请稍后再试。',hidden:'地区已隐藏或未知',first:'从下一次有效连击开始计榜。',
 close:'关闭',remove:'退出将永久删除本次会话的榜单记录，确定退出吗？'
}

const texts: Record<string,typeof zh> = {
 'zh-CN':zh,
 'zh-TW':{
  title:'全球連擊榜',open:'開啟全球連擊榜',top:'全球前 50 名',rank:'名次',player:'玩家',best:'最高連擊',me:'我的排名',
  unranked:'尚無排名',empty:'目前還沒有人上榜',join:'加入全球榜',leave:'退出並刪除',confirm:'確認退出',cancel:'取消',
  refresh:'重新整理',sync:'更新上榜資料',settings:'修改暱稱和地區顯示',
  privacy:'加入後上傳命中節奏供驗證，公開暱稱、選擇顯示的旗幟和最高連擊。退出或此瀏覽器匿名工作階段到期（最長 30 天）即刪除紀錄。請勿使用真名。',
  rule:'僅計入加入後的線上連擊。1.5 秒內續連，同分並列。',
  loading:'載入中…',offline:'排行榜暫時離線，仍可在本機遊玩。',safety:'請更換暱稱，避免使用聯絡方式等個人資料。',
  slow:'操作太頻繁，請稍後再試。',denied:'無法完成操作，請重新整理後再試。',connecting:'連線中…',ready:'已開始計分排名',
  limited:'這次連擊未通過驗證，請稍後再試。',hidden:'地區已隱藏或未知',first:'從下一次有效連擊開始計入排名。',
  close:'關閉',remove:'退出後將永久刪除此工作階段的排行榜紀錄，確定退出嗎？'
 },
 en:{
  title:'Combo rankings',open:'Open global combo leaderboard',top:'Global top 50',rank:'Rank',player:'Player',best:'Best combo',me:'My rank',
  unranked:'Unranked',empty:'No scores yet',join:'Join leaderboard',leave:'Leave & delete',confirm:'Confirm exit',cancel:'Cancel',
  refresh:'Refresh',sync:'Update profile',settings:'Edit name & region visibility',
  privacy:'We check hit timing and show your nickname, best combo and optional flag. We delete your entry when you leave or this anonymous browser session expires (up to 30 days). Avoid real names.',
  rule:'Only online combos after joining count. Hit again within 1.5 s. Ties share a rank.',
  loading:'Loading…',offline:'Leaderboard offline. You can still play locally.',safety:'Choose a different nickname without personal or contact details.',
  slow:'Too many requests. Try again later.',denied:'Couldn’t complete that. Refresh and try again.',connecting:'Connecting…',ready:'Ranked play active',
  limited:'We couldn’t verify this combo. Try again later.',hidden:'Region hidden or unknown',first:'Your next valid combo will put you on the board.',
  close:'Close',remove:'Leave and permanently delete this session’s leaderboard entry?'
 },
 ja:{
  title:'コンボランキング',open:'世界コンボランキングを開く',top:'世界トップ50',rank:'順位',player:'プレイヤー',best:'最高コンボ',me:'自分の順位',
  unranked:'順位なし',empty:'まだ記録がありません',join:'ランキングに参加',leave:'退出して削除',confirm:'退出する',cancel:'キャンセル',
  refresh:'更新',sync:'登録情報を更新',settings:'名前と地域の表示を変更',
  privacy:'参加後は命中間隔を確認し、名前・最高コンボ・任意の旗を公開。退出時か匿名セッション終了時（最長30日）に記録を削除します。本名は使わないでください。',
  rule:'参加後のオンライン記録が対象。1.5秒以内に当てて継続。同点は同順位。',
  loading:'読み込み中…',offline:'ランキングに接続できません。オフラインでも遊べます。',safety:'連絡先などの個人情報を含まない別の名前を選んでください。',
  slow:'操作が多すぎます。少し待ってからお試しください。',denied:'更新してからもう一度お試しください。',connecting:'接続中…',ready:'ランキングに参加中',
  limited:'今回のコンボを確認できませんでした。しばらくしてからお試しください。',hidden:'地域は非公開または不明',first:'次の有効なコンボから順位に反映されます。',
  close:'閉じる',remove:'退出してこのセッションのランキング記録を削除しますか？ 元には戻せません。'
 },
 ko:{
  title:'세계 콤보 순위',open:'세계 콤보 순위 열기',top:'세계 상위 50명',rank:'순위',player:'플레이어',best:'최고 콤보',me:'내 순위',
  unranked:'순위 없음',empty:'아직 기록이 없어요',join:'순위에 참여',leave:'탈퇴 및 삭제',confirm:'탈퇴하기',cancel:'취소',
  refresh:'새로고침',sync:'순위 정보 갱신',settings:'닉네임 및 지역 공개 설정',
  privacy:'참여 시 명중 간격을 확인하고 닉네임, 최고 콤보, 허용한 깃발을 공개해요. 탈퇴하거나 이 브라우저의 익명 세션이 만료되면(최대 30일) 기록을 삭제해요. 실명은 피하세요.',
  rule:'참여 후 온라인 콤보만 집계해요. 1.5초 안에 다시 맞히세요. 동점은 공동 순위예요.',
  loading:'불러오는 중…',offline:'순위에 연결할 수 없어요. 오프라인으로 계속 플레이할 수 있어요.',safety:'연락처 등 개인정보가 없는 다른 닉네임을 사용하세요.',
  slow:'요청이 많아요. 잠시 후 다시 시도하세요.',denied:'새로고침 후 다시 시도하세요.',connecting:'연결 중…',ready:'순위 집계 중',
  limited:'이번 콤보를 확인할 수 없어요. 잠시 후 다시 시도하세요.',hidden:'지역 비공개 또는 알 수 없음',first:'다음 유효한 콤보부터 순위에 반영돼요.',
  close:'닫기',remove:'탈퇴하고 이번 세션의 순위 기록을 영구 삭제할까요?'
 },
 fr:{
  title:'Classement des combos',open:'Ouvrir le classement mondial des combos',top:'Top 50 mondial',rank:'Rang',player:'Joueur',best:'Record',me:'Mon rang',
  unranked:'Sans rang',empty:'Aucun record pour le moment',join:'Participer',leave:'Quitter et effacer',confirm:'Confirmer le retrait',cancel:'Annuler',
  refresh:'Actualiser',sync:'Mettre à jour le profil',settings:'Pseudo et visibilité de la région',
  privacy:'Rythme des coups vérifié. Pseudo, record et drapeau facultatif publics jusqu’au retrait ou à la fin de la session anonyme du navigateur (30 jours max.). Évitez votre vrai nom.',
  rule:'Combos en ligne après inscription. 1,5 s max. entre deux touches. Même score, même rang.',
  loading:'Chargement…',offline:'Classement indisponible. Vous pouvez jouer hors ligne.',safety:'Choisissez un autre pseudo sans coordonnées ni données personnelles.',
  slow:'Trop de demandes. Réessayez plus tard.',denied:'Actualisez la page et réessayez.',connecting:'Connexion…',ready:'Classement actif',
  limited:'Combo non validé. Réessayez plus tard.',hidden:'Région masquée ou inconnue',first:'Votre prochain combo valide vous donnera un rang.',
  close:'Fermer',remove:'Quitter le classement et supprimer définitivement votre entrée pour cette session ?'
 },
 de:{
  title:'Combo-Rangliste',open:'Weltweite Combo-Rangliste öffnen',top:'Top 50 weltweit',rank:'Rang',player:'Spieler',best:'Rekord',me:'Mein Rang',
  unranked:'Ohne Rang',empty:'Noch keine Einträge',join:'Teilnehmen',leave:'Austreten und löschen',confirm:'Austritt bestätigen',cancel:'Abbrechen',
  refresh:'Aktualisieren',sync:'Profil aktualisieren',settings:'Name und Sichtbarkeit der Region',
  privacy:'Wir prüfen Trefferabstände. Spitzname, Rekord und optionale Flagge bleiben bis zum Austritt oder Ende der anonymen Browsersitzung öffentlich (max. 30 Tage). Keinen echten Namen nutzen.',
  rule:'Nur Online-Combos ab Teilnahme. Max. 1,5 s pro Treffer. Gleiche Punktzahl, gleicher Rang.',
  loading:'Wird geladen…',offline:'Rangliste nicht erreichbar. Du kannst offline weiterspielen.',safety:'Wähle einen anderen Namen ohne Kontaktdaten oder persönliche Angaben.',
  slow:'Zu viele Anfragen. Versuch es später erneut.',denied:'Bitte neu laden und erneut versuchen.',connecting:'Verbinde…',ready:'Wertung aktiv',
  limited:'Combo nicht bestätigt. Versuch es später erneut.',hidden:'Region verborgen oder unbekannt',first:'Die nächste gültige Combo bringt dich auf die Rangliste.',
  close:'Schließen',remove:'Austreten und den Ranglisteneintrag dieser Sitzung unwiderruflich löschen?'
 },
 it:{
  title:'Classifica combo',open:'Apri la classifica mondiale delle combo',top:'Top 50 mondiale',rank:'Pos.',player:'Giocatore',best:'Record',me:'La mia posizione',
  unranked:'Senza posizione',empty:'Nessun record per ora',join:'Partecipa',leave:'Esci ed elimina',confirm:'Conferma uscita',cancel:'Annulla',
  refresh:'Aggiorna',sync:'Aggiorna profilo',settings:'Nome e visibilità della regione',
  privacy:'Verifichiamo il ritmo dei colpi. Nickname, record e bandiera facoltativa sono pubblici fino all’uscita o alla fine della sessione anonima del browser (max 30 giorni). Evita il nome reale.',
  rule:'Solo combo online dopo l’adesione. Max 1,5 s tra i colpi. Stesso punteggio, stessa posizione.',
  loading:'Caricamento…',offline:'Classifica non disponibile. Puoi continuare a giocare offline.',safety:'Scegli un altro nome senza contatti o dati personali.',
  slow:'Troppe richieste. Riprova più tardi.',denied:'Ricarica la pagina e riprova.',connecting:'Connessione…',ready:'Classifica attiva',
  limited:'Combo non verificata. Riprova più tardi.',hidden:'Regione nascosta o sconosciuta',first:'Entrerai in classifica con la prossima combo valida.',
  close:'Chiudi',remove:'Vuoi uscire ed eliminare definitivamente la voce di questa sessione dalla classifica?'
 },
 ru:{
  title:'Рейтинг комбо',open:'Открыть мировой рейтинг комбо',top:'Топ-50 мира',rank:'Место',player:'Игрок',best:'Рекорд',me:'Моё место',
  unranked:'Без места',empty:'Рекордов пока нет',join:'Участвовать',leave:'Выйти и удалить',confirm:'Подтвердить выход',cancel:'Отмена',
  refresh:'Обновить',sync:'Обновить профиль',settings:'Ник и видимость региона',
  privacy:'Проверяем ритм попаданий. Ник, рекорд и флаг по желанию видны до выхода из рейтинга или конца анонимного сеанса браузера (до 30 дней). Не указывайте настоящее имя.',
  rule:'Только онлайн после вступления. До 1,5 с между попаданиями. Равный счёт — общее место.',
  loading:'Загрузка…',offline:'Рейтинг недоступен. Можно продолжать играть без сети.',safety:'Выберите другой ник без личных данных и контактов.',
  slow:'Слишком много запросов. Повторите позже.',denied:'Обновите страницу и повторите попытку.',connecting:'Подключение…',ready:'Рейтинг активен',
  limited:'Не удалось подтвердить комбо. Повторите позже.',hidden:'Регион скрыт или неизвестен',first:'Следующее подтверждённое комбо попадёт в рейтинг.',
  close:'Закрыть',remove:'Выйти из рейтинга и навсегда удалить запись этого сеанса?'
 },
 ar:{
  title:'ترتيب السلاسل',open:'فتح الترتيب العالمي للضربات المتتالية',top:'أفضل 50 عالميًا',rank:'المركز',player:'اللاعب',best:'أفضل سلسلة',me:'ترتيبي',
  unranked:'بلا ترتيب',empty:'لا توجد نتائج بعد',join:'انضم إلى الترتيب',leave:'انسحب واحذف النتيجة',confirm:'تأكيد الانسحاب',cancel:'إلغاء',
  refresh:'تحديث',sync:'تحديث بياناتي',settings:'تعديل اللقب وإظهار المنطقة',
  privacy:'عند الانضمام نتحقق من توقيت الإصابات ونعرض لقبك ورقمك القياسي والعلم الاختياري حتى الانسحاب أو انتهاء جلسة المتصفح المجهولة (حتى 30 يومًا). تجنب اسمك الحقيقي.',
  rule:'فقط السلاسل عبر الإنترنت بعد الانضمام. أصب مجددًا خلال 1.5 ثانية. للمتعادلين المركز نفسه.',
  loading:'جارٍ التحميل…',offline:'الترتيب غير متاح. يمكنك مواصلة اللعب دون اتصال.',safety:'اختر لقبًا آخر لا يتضمن معلومات شخصية أو بيانات اتصال.',
  slow:'طلبات كثيرة. حاول لاحقًا.',denied:'تعذّر إتمام الطلب. حدّث الصفحة وحاول مجددًا.',connecting:'جارٍ الاتصال…',ready:'احتساب الترتيب مفعّل',
  limited:'تعذّر التحقق من هذه السلسلة. حاول لاحقًا.',hidden:'المنطقة مخفية أو غير معروفة',first:'سيظهر ترتيبك بعد أول سلسلة صالحة.',
  close:'إغلاق',remove:'هل تريد الانسحاب وحذف سجل هذه الجلسة من الترتيب نهائيًا؟'
 },
 hi:{
  title:'कॉम्बो रैंकिंग',open:'वैश्विक कॉम्बो रैंकिंग खोलें',top:'दुनिया के शीर्ष 50',rank:'रैंक',player:'खिलाड़ी',best:'सर्वश्रेष्ठ कॉम्बो',me:'मेरी रैंक',
  unranked:'अभी कोई रैंक नहीं',empty:'अभी कोई रिकॉर्ड नहीं है',join:'रैंकिंग में शामिल हों',leave:'छोड़ें और रिकॉर्ड हटाएँ',confirm:'छोड़ने की पुष्टि करें',cancel:'रद्द करें',
  refresh:'रीफ़्रेश करें',sync:'प्रोफ़ाइल अपडेट करें',settings:'उपनाम और क्षेत्र की सेटिंग',
  privacy:'हिट के समय की जाँच होती है। उपनाम, रिकॉर्ड और वैकल्पिक झंडा रैंकिंग छोड़ने या ब्राउज़र का गुमनाम सत्र खत्म होने तक सार्वजनिक हैं (अधिकतम 30 दिन)। असली नाम न दें।',
  rule:'शामिल होने के बाद ऑनलाइन कॉम्बो ही गिने जाएँगे। 1.5 सेकंड में फिर हिट करें। बराबर स्कोर, एक रैंक।',
  loading:'लोड हो रहा है…',offline:'रैंकिंग उपलब्ध नहीं है। आप ऑफ़लाइन खेल सकते हैं।',safety:'दूसरा उपनाम चुनें जिसमें संपर्क या निजी जानकारी न हो।',
  slow:'बहुत सारे अनुरोध आए हैं। कुछ देर बाद कोशिश करें।',denied:'पेज रीफ़्रेश करके फिर कोशिश करें।',connecting:'कनेक्ट हो रहा है…',ready:'रैंकिंग चालू है',
  limited:'इस कॉम्बो की पुष्टि नहीं हो सकी। बाद में फिर कोशिश करें।',hidden:'क्षेत्र छिपा है या अज्ञात है',first:'अगले मान्य कॉम्बो से आपकी रैंक दिखेगी।',
  close:'बंद करें',remove:'रैंकिंग छोड़कर इस सत्र का रिकॉर्ड हमेशा के लिए हटाएँ?'
 },
 pt:{
  title:'Ranking de combos',open:'Abrir ranking mundial de combos',top:'Top 50 mundial',rank:'Pos.',player:'Jogador',best:'Recorde',me:'Minha posição',
  unranked:'Sem posição',empty:'Ainda não há recordes',join:'Entrar no ranking',leave:'Sair e excluir',confirm:'Confirmar saída',cancel:'Cancelar',
  refresh:'Atualizar',sync:'Atualizar perfil',settings:'Apelido e visibilidade da região',
  privacy:'Verificamos o ritmo dos acertos. Apelido, recorde e bandeira opcional ficam públicos até você sair ou a sessão anônima do navegador expirar (até 30 dias). Evite o nome real.',
  rule:'Só combos online após entrar. Até 1,5 s entre acertos. Empates dividem a posição.',
  loading:'Carregando…',offline:'Ranking indisponível. Você ainda pode jogar offline.',safety:'Escolha outro apelido sem dados pessoais ou de contato.',
  slow:'Muitos pedidos. Tente mais tarde.',denied:'Atualize a página e tente de novo.',connecting:'Conectando…',ready:'Ranking ativo',
  limited:'Não foi possível validar o combo. Tente mais tarde.',hidden:'Região oculta ou desconhecida',first:'Seu próximo combo válido entra no ranking.',
  close:'Fechar',remove:'Sair do ranking e apagar definitivamente o registro desta sessão?'
 },
 es:{
  title:'Tabla de combos',open:'Abrir la clasificación mundial de combos',top:'Los 50 mejores del mundo',rank:'Puesto',player:'Jugador',best:'Récord',me:'Mi puesto',
  unranked:'Sin clasificar',empty:'Aún no hay récords',join:'Participar',leave:'Salir y eliminar',confirm:'Confirmar salida',cancel:'Cancelar',
  refresh:'Actualizar',sync:'Actualizar perfil',settings:'Apodo y visibilidad de la región',
  privacy:'Verificamos el ritmo de aciertos. Tu apodo, récord y bandera opcional son públicos hasta que salgas o caduque la sesión anónima del navegador (máx. 30 días). Evita tu nombre real.',
  rule:'Solo combos en línea tras unirte. Máx. 1,5 s entre aciertos. Los empates comparten puesto.',
  loading:'Cargando…',offline:'Clasificación no disponible. Puedes seguir jugando sin conexión.',safety:'Elige otro apodo sin datos personales ni de contacto.',
  slow:'Demasiadas solicitudes. Inténtalo más tarde.',denied:'Actualiza la página y vuelve a intentarlo.',connecting:'Conectando…',ready:'Clasificación activa',
  limited:'No se pudo verificar el combo. Inténtalo más tarde.',hidden:'Región oculta o desconocida',first:'Tu próximo combo válido te dará un puesto.',
  close:'Cerrar',remove:'¿Salir de la clasificación y borrar definitivamente el registro de esta sesión?'
 },
 th:{
  title:'อันดับคอมโบโลก',open:'เปิดอันดับคอมโบทั่วโลก',top:'50 อันดับแรกของโลก',rank:'อันดับ',player:'ผู้เล่น',best:'คอมโบสูงสุด',me:'อันดับของฉัน',
  unranked:'ยังไม่มีอันดับ',empty:'ยังไม่มีสถิติ',join:'เข้าร่วมจัดอันดับ',leave:'ออกและลบสถิติ',confirm:'ยืนยันการออก',cancel:'ยกเลิก',
  refresh:'รีเฟรช',sync:'อัปเดตโปรไฟล์',settings:'แก้ไขชื่อเล่นและการแสดงภูมิภาค',
  privacy:'เมื่อเข้าร่วม ระบบจะตรวจจังหวะที่โจมตีโดนและแสดงชื่อเล่น สถิติ และธงหากอนุญาต จนกว่าจะออกหรือเซสชันนิรนามของเบราว์เซอร์นี้หมดอายุ (ไม่เกิน 30 วัน) อย่าใช้ชื่อจริง',
  rule:'นับคอมโบออนไลน์หลังเข้าร่วม โจมตีให้โดนอีกใน 1.5 วินาที คะแนนเท่ากันใช้อันดับร่วมกัน',
  loading:'กำลังโหลด…',offline:'อันดับไม่พร้อมใช้งาน ยังเล่นแบบออฟไลน์ได้',safety:'โปรดใช้ชื่อเล่นอื่นที่ไม่มีข้อมูลติดต่อหรือข้อมูลส่วนตัว',
  slow:'ส่งคำขอถี่เกินไป โปรดลองอีกครั้งภายหลัง',denied:'ทำรายการไม่สำเร็จ โปรดรีเฟรชแล้วลองอีกครั้ง',connecting:'กำลังเชื่อมต่อ…',ready:'กำลังจัดอันดับ',
  limited:'ยืนยันคอมโบนี้ไม่ได้ โปรดลองอีกครั้งภายหลัง',hidden:'ซ่อนภูมิภาคหรือไม่ทราบภูมิภาค',first:'คอมโบถัดไปที่ผ่านการยืนยันจะใช้จัดอันดับ',
  close:'ปิด',remove:'ออกจากการจัดอันดับและลบสถิติของเซสชันนี้อย่างถาวรไหม'
 },
}
export function rankText(){return texts[lang] || texts.en}
