import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // Self-signed HTTPS so the dev server is a secure context (camera / getUserMedia on phones over LAN)
    basicSsl(),
  ],
  server: {
    host: true, // expose on local network so phone can connect for scan relay
    port: 5173, // preferred port; falls back to next available if taken
  },
})
