# Bluetooth bridge with React Native and Expo

Code for the article "Bluetooth pela internet: o rádio fica em casa", published in Portuguese on the blog psilva1982.dev.

A phone near a heart rate sensor reads it over Bluetooth and forwards the readings to a server. Another phone, anywhere, shows them and sends a command back.

The tests use a simulated sensor. The whole setup has not been tested with a physical sensor yet.

## Running it

You need Node 22 and two phones. The app does not run in Expo Go, because it uses a native Bluetooth library.

1. Install the dependencies and start the relay on your computer:

   ```bash
   npm install
   GATEWAY_TOKEN=secret-one CLIENT_TOKEN=secret-two npm run relay
   ```

2. Copy `.env.example` to `.env.local` and fill in the phone's role, the computer's IP address and the token for that role.
3. With the phone plugged in, run `npm run android` or `npm run ios` (the latter needs a Mac with Xcode).
4. Change the values in `.env.local` and repeat step 3 on the other phone.

The fixed tokens are for learning only: anything that starts with `EXPO_PUBLIC_` is readable in the compiled app. Outside your local network, use `wss://`.

## Tests

```bash
npm test
npm run typecheck
```

## Layout

| Path | Role |
|---|---|
| `src/protocol.ts` | Messages that travel over the network |
| `src/server/relay.ts` | Relay server |
| `src/ble/` | Permissions and sensor reading |
| `src/link.ts` | Server connection, with retries |
| `src/gateway.ts` | Bridge between the sensor and the server |
| `src/screens/` | The two screens |

`App.tsx`, `.env.example` and the tests exist only here; the article does not show them. On-screen text is in Portuguese, as in the article.
