/**
 * Auris OBD2 Bot — Google Apps Script
 *
 * Токен бота НЕ в коде: Project Settings -> Script Properties ->
 * TELEGRAM_BOT_TOKEN = токен от BotFather.
 *
 * После деплоя веб-приложения (Execute as: Me, Access: Anyone)
 * один раз запустить функцию setup() из редактора:
 * поставит webhook, кнопку меню мини-приложения и команды.
 */

var MINI_APP_URL = 'https://aleksejhalimonenko.github.io/auris-obd2/';

function token_() {
  return PropertiesService.getScriptProperties().getProperty('TELEGRAM_BOT_TOKEN');
}

function tg_(method, payload) {
  var res = UrlFetchApp.fetch('https://api.telegram.org/bot' + token_() + '/' + method, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload || {}),
    muteHttpExceptions: true
  });
  return JSON.parse(res.getContentText());
}

function setup() {
  var url = ScriptApp.getService().getUrl();
  var hook = tg_('setWebhook', { url: url, drop_pending_updates: true });
  var menu = tg_('setChatMenuButton', {
    menu_button: { type: 'web_app', text: 'Auris OBD2', web_app: { url: MINI_APP_URL } }
  });
  var cmds = tg_('setMyCommands', {
    commands: [
      { command: 'start', description: 'Открыть Auris OBD2' },
      { command: 'app', description: 'Мини-приложение' },
      { command: 'master', description: 'Ссылка для главного телефона (Chrome)' },
      { command: 'help', description: 'Помощь' }
    ]
  });
  Logger.log(JSON.stringify({ webhook: hook, menu: menu, commands: cmds }));
}

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, service: 'auris-obd2-bot', version: 1 }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  // Telegram webhook: ничего не возвращаем, иначе Apps Script отдаёт 302
  // и Telegram копит очередь повторов (проверено на MoneyTaxi).
  try {
    var update = JSON.parse(e.postData.contents);
    var msg = update.message;
    if (!msg || !msg.text) return;
    var chatId = msg.chat.id;
    var cmd = msg.text.trim().toLowerCase().split(/\s+/)[0].split('@')[0];

    if (cmd === '/start' || cmd === '/app') {
      tg_('sendMessage', {
        chat_id: chatId,
        text: '🚗 Auris OBD2\n\nГость: открой мини-приложение кнопкой ниже.\nГлавный телефон (в машине): открой страницу в Chrome на Android командой /master — внутри Telegram Bluetooth не работает.',
        reply_markup: {
          inline_keyboard: [[
            { text: '🚗 Открыть Auris OBD2', web_app: { url: MINI_APP_URL } }
          ]]
        }
      });
    } else if (cmd === '/master') {
      tg_('sendMessage', {
        chat_id: chatId,
        text: 'Главный телефон: открой эту ссылку в Chrome на Android и подключись к адаптеру:\n' + MINI_APP_URL
      });
    } else if (cmd === '/help') {
      tg_('sendMessage', {
        chat_id: chatId,
        text: '/app — мини-приложение гостя\n/master — ссылка для главного телефона\n\nГлавный подключается к OBD2-адаптеру по Bluetooth из Chrome, гость смотрит данные и управляет разрешёнными параметрами через бота.'
      });
    } else if (cmd.charAt(0) === '/') {
      tg_('sendMessage', { chat_id: chatId, text: 'Не знаю такую команду. /help — помощь.' });
    }
  } catch (err) {
    Logger.log('doPost error: ' + err);
  }
}
