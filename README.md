# 📻 Bluetooth bridge with React Native and Expo

Bluetooth gives up after a few meters. The internet doesn't. This project introduces the two of them.

It is the code for the article "Bluetooth pela internet: o rádio fica em casa", published in Portuguese on the blog psilva1982.dev. One phone stays near a heart rate sensor 💓, listens to it and passes the gossip to a server. Another phone, anywhere in the world, shows the beats and sends a command back.

> 🩺 Honesty corner: the tests use a simulated sensor. The whole setup hasn't met a physical one yet. And please don't use it as a medical alarm.

## 🚀 Build the bridge

You need Node 22 and two phones. Expo Go won't do, because the app uses a native Bluetooth library.

1. Install the dependencies and start the relay on your computer:

   ```bash
   npm install
   GATEWAY_TOKEN=secret-one CLIENT_TOKEN=secret-two npm run relay
   ```

2. Copy `.env.example` to `.env.local` and tell the phone who it is: its role, the computer's IP address and the token for that role.
3. Plug the phone in and run `npm run android` or `npm run ios` (the latter needs a Mac with Xcode).
4. Change the values in `.env.local` and repeat step 3 on the other phone. 📱📱

🔐 The fixed tokens are for learning only: anything that starts with `EXPO_PUBLIC_` is readable in the compiled app. Outside your local network, use `wss://`.

## 🧪 Check its pulse

```bash
npm test
npm run typecheck
```

## 🗺️ Who does what

| Path | Role |
|---|---|
| `src/protocol.ts` | The few words everyone agreed to use |
| `src/server/relay.ts` | The relay: checks tokens, passes messages on and stores no readings |
| `src/ble/` | Asks for permission and listens to the sensor |
| `src/link.ts` | The server connection, which retries when it drops |
| `src/gateway.ts` | The bridge itself, and the bouncer that turns away late or repeated commands |
| `src/screens/` | The two screens |

`App.tsx`, `.env.example` and the tests exist only here; the article doesn't show them. On-screen text is in Portuguese, as in the article. 🇧🇷
