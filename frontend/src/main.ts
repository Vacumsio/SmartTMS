import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import { createPinia } from 'pinia';
import LoadingState from './components/LoadingState.vue'; // Импорт

const app = createApp(App);

app.use(router);
app.use(createPinia());

// Регистрация глобального компонента
app.component('LoadingState', LoadingState);

app.mount('#app');
