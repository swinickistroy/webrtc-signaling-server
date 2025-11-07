# WebRTC Signaling Server

Serwer WebSocket do obsługi połączeń WebRTC dla wtyczki WordPress Customer Management Plugin.

## 🚀 Wdrożenie na Railway.app

### Krok 1: Załóż konto na Railway
1. Wejdź na [railway.app](https://railway.app)
2. Kliknij "Start a New Project"
3. Zaloguj się przez GitHub (lub email)

### Krok 2: Stwórz nowy projekt
1. Kliknij "New Project"
2. Wybierz "Empty Project"
3. Nazwij projekt: `webrtc-signaling-server`

### Krok 3: Wdróż kod
**Opcja A: Z GitHub (zalecane)**
1. Stwórz nowe repozytorium na GitHub
2. Wgraj pliki: `server.js`, `package.json`, `README.md`
3. W Railway kliknij "New" → "GitHub Repo"
4. Wybierz swoje repozytorium

**Opcja B: Bezpośrednie wgranie**
1. W Railway kliknij "New" → "Empty Service"
2. Kliknij "Settings" → "Source"
3. Wybierz "Deploy from CLI"
4. Zainstaluj Railway CLI:
   ```bash
   npm install -g @railway/cli
   ```
5. Zaloguj się:
   ```bash
   railway login
   ```
6. Wdróż:
   ```bash
   railway up
   ```

### Krok 4: Skonfiguruj zmienne środowiskowe
1. W Railway przejdź do "Variables"
2. Dodaj zmienną:
   - `PORT` = `3000` (opcjonalnie, Railway ustawi automatycznie)

### Krok 5: Wygeneruj domenę
1. Przejdź do "Settings"
2. Kliknij "Generate Domain"
3. Skopiuj URL: `https://twoja-nazwa.railway.app`

### Krok 6: Testuj połączenie
1. Otwórz w przeglądarce: `https://twoja-nazwa.railway.app`
2. Powinieneś zobaczyć:
   ```json
   {
     "status": "ok",
     "message": "WebRTC Signaling Server is running",
     "rooms": 0,
     "connections": 0
   }
   ```

### Krok 7: Wprowadź URL do WordPress
1. Przejdź do: **Ustawienia → Integracje**
2. Sekcja: **Railway WebRTC Server**
3. Wprowadź URL: `wss://twoja-nazwa.railway.app`
4. Kliknij "Zapisz"

---

## 📝 Testowanie lokalne

### Instalacja
```bash
npm install
```

### Uruchomienie
```bash
npm start
```

### Testowanie
```bash
# Terminal 1
npm start

# Terminal 2
curl http://localhost:3000
```

---

## 🔧 Struktura projektu

```
webrtc-signaling-server/
├── server.js          # Główny plik serwera
├── package.json       # Zależności Node.js
└── README.md          # Instrukcje
```

---

## 📊 API Endpoints

### HTTP Endpoints

#### `GET /`
Status serwera i statystyki
```json
{
  "status": "ok",
  "message": "WebRTC Signaling Server is running",
  "rooms": 2,
  "connections": 5
}
```

#### `GET /health`
Health check dla Railway
```json
{
  "status": "ok"
}
```

### WebSocket Messages

#### Client → Server

**Join room:**
```json
{
  "type": "join",
  "roomId": "room-123",
  "userId": "user-456",
  "username": "Jan Kowalski",
  "isAdmin": false
}
```

**Send offer:**
```json
{
  "type": "offer",
  "roomId": "room-123",
  "targetUserId": "user-789",
  "offer": { ... }
}
```

**Send answer:**
```json
{
  "type": "answer",
  "roomId": "room-123",
  "targetUserId": "user-456",
  "answer": { ... }
}
```

**Send ICE candidate:**
```json
{
  "type": "ice-candidate",
  "roomId": "room-123",
  "targetUserId": "user-456",
  "candidate": { ... }
}
```

**Leave room:**
```json
{
  "type": "leave",
  "roomId": "room-123",
  "userId": "user-456"
}
```

**Chat message:**
```json
{
  "type": "chat",
  "roomId": "room-123",
  "message": "Hello everyone!"
}
```

#### Server → Client

**Users list:**
```json
{
  "type": "users",
  "users": [
    {
      "userId": "user-789",
      "username": "Anna Nowak",
      "isAdmin": true
    }
  ]
}
```

**User joined:**
```json
{
  "type": "user-joined",
  "userId": "user-789",
  "username": "Anna Nowak",
  "isAdmin": false
}
```

**User left:**
```json
{
  "type": "user-left",
  "userId": "user-789"
}
```

**Receive offer:**
```json
{
  "type": "offer",
  "fromUserId": "user-456",
  "offer": { ... }
}
```

**Receive answer:**
```json
{
  "type": "answer",
  "fromUserId": "user-789",
  "answer": { ... }
}
```

**Receive ICE candidate:**
```json
{
  "type": "ice-candidate",
  "fromUserId": "user-456",
  "candidate": { ... }
}
```

**Chat message:**
```json
{
  "type": "chat",
  "userId": "user-456",
  "message": "Hello!",
  "timestamp": 1699364400000
}
```

---

## 🐛 Troubleshooting

### Problem: "Cannot connect to WebSocket"
- Sprawdź czy URL zaczyna się od `wss://` (nie `https://`)
- Sprawdź czy Railway wygenerował domenę
- Sprawdź logi w Railway Dashboard

### Problem: "Connection timeout"
- Sprawdź czy serwer działa: `https://twoja-nazwa.railway.app`
- Sprawdź czy firewall nie blokuje WebSocket

### Problem: "Railway sleep mode"
- Darmowy plan Railway może usypiać po nieaktywności
- Rozwiązanie: Upgrade do płatnego planu lub użyj "keep-alive" ping

---

## 📄 Licencja

MIT
