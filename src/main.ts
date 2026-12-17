import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from './App.vue'
import { initializeStorage } from './services/storage'
import './style.css'

async function bootstrap(): Promise<void> {
  await initializeStorage()

  createApp(App)
    .use(createPinia())
    .mount('#app')
}

void bootstrap()
