// Panel ile bilgisayardaki yardımcı program arasında köprü kurar.
"use strict";

const HOST = "com.youtube_klip_alici";

chrome.action.onClicked.addListener((tab) => {
  // YouTube dışındaki sekmelerde alıcı yoktur, hata yok sayılır.
  chrome.tabs.sendMessage(tab.id, "toggle-panel").catch(() => {});
});

chrome.runtime.onConnect.addListener((panel) => {
  const host = chrome.runtime.connectNative(HOST);
  let panelOpen = true;
  let finished = false;
  const tell = (message) => panelOpen && panel.postMessage(message);

  panel.onMessage.addListener((message) => {
    if (message.type === "cancel") {
      finished = true;
      host.disconnect();
    } else host.postMessage(message);
  });
  // Sekme kapanınca yardımcıya dokunulmaz, indirme arkada tamamlanır.
  panel.onDisconnect.addListener(() => (panelOpen = false));

  host.onMessage.addListener((message) => {
    if (message.type === "done" || message.type === "error") finished = true;
    tell(message);
  });
  host.onDisconnect.addListener(() => {
    const reason = chrome.runtime.lastError?.message ?? "";
    if (!finished) {
      const missing = /not found|forbidden/i.test(reason);
      tell({
        type: "error",
        text: missing
          ? "Yardımcı program bulunamadı. yardimci klasöründeki kur.bat dosyasını çalıştır."
          : `Yardımcı program beklenmedik şekilde kapandı. ${reason}`,
      });
    }
    if (panelOpen) panel.disconnect();
  });
});
