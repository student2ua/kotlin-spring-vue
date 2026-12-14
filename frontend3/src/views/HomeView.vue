<template>
  <v-container class="page" fluid>
    <h1 class="text-h4 font-weight-bold mb-2">
      Вітаємо{{ auth.username ? `, ${auth.username}` : "" }}!
    </h1>
    <p class="text-subtitle-1 text-muted mb-6">
      Оберіть розділ, щоб продовжити роботу.
    </p>

    <v-row>
      <v-col cols="12" md="6" lg="4">
        <v-card
          to="/grades"
          color="primary"
          variant="tonal"
          class="home-card pa-2"
          data-testid="home-grades-card"
        >
          <v-card-item>
            <template #prepend>
              <v-icon size="36">mdi-clipboard-text-outline</v-icon>
            </template>
            <v-card-title>Оцінки</v-card-title>
            <v-card-subtitle>
              Журнал оцінок і пропусків занять
            </v-card-subtitle>
          </v-card-item>
          <v-card-text class="text-body-2">
            Вибір предмета, типу викладання та групи; редагування оцінок,
            автоматичний підрахунок суми балів і пропусків.
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="6" lg="4">
        <v-card variant="tonal" class="home-card pa-2" disabled>
          <v-card-item>
            <template #prepend>
              <v-icon size="36">mdi-map-legend</v-icon>
            </template>
            <v-card-title>Технологічні карти</v-card-title>
            <v-card-subtitle>Розділ у розробці</v-card-subtitle>
          </v-card-item>
          <v-card-text class="text-body-2">
            Перегляд технологічних карт дисциплін зʼявиться у наступній версії
            порталу.
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
import { useAuthStore } from "@/stores/auth";

const auth = useAuthStore();
</script>

<style scoped>
.home-card {
  height: 100%;
  transition: transform 0.15s ease;
}

a.home-card:hover {
  transform: translateY(-2px);
}
</style>
