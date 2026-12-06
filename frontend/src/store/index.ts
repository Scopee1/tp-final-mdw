import { configureStore } from "@reduxjs/toolkit";
import { appointmentsApi } from "./appointmentsApi";
import { healthInsurancesApi } from "./healthInsurancesApi";
import { patientsApi } from "./patientsApi";
import { usersApi } from "./usersApi";

// La sesion no vive aca: la maneja useSession() de Better Auth (ver lib/auth-client.ts).
export const store = configureStore({
  reducer: {
    [healthInsurancesApi.reducerPath]: healthInsurancesApi.reducer,
    [patientsApi.reducerPath]: patientsApi.reducer,
    [appointmentsApi.reducerPath]: appointmentsApi.reducer,
    [usersApi.reducerPath]: usersApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      healthInsurancesApi.middleware,
      patientsApi.middleware,
      appointmentsApi.middleware,
      usersApi.middleware,
    ),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
