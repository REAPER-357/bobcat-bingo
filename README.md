# BOBCAT BINGO
Put your icon.png (and small-icon.png) in www/.

Android host:  npm install, then npm run android:add (first time), npm run android:sync, npm run android:open
Computer host: npm run host, then open http://localhost:8357

Players join on the same Wi-Fi (or the host's hotspot) by scanning the QR code. They only need a browser.
If a computer firewall blocks players: sudo ufw allow 8357/tcp

## Web / PWA hosting (GitHub Pages)
Upload the contents of www/ to the root of the Pages site. HOST then uses web mode: internet is needed,
a PeerJS server introduces the phones, and WebRTC connects them. Server settings are in NET in index.html.
