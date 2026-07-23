import api from "./axiosConfig";

export const getConversacion = (idUsuario) =>
  api.get("/comunicacion/mensajes/conversacion/", {
    params: { con: idUsuario },
  });

export const enviarMensaje = (data) =>
  api.post("/comunicacion/mensajes/", data);

export const getMensajes = (params) =>
  api.get("/comunicacion/mensajes/", { params });

export const getMensajesRecibidos = () =>
  api.get("/comunicacion/mensajes/no-leidos/");

export const getNotificaciones = (params) =>
  api.get("/comunicacion/notificaciones/", { params });

export const getNotificacionesNoLeidas = () =>
  api.get("/comunicacion/notificaciones/no-leidas/");

export const marcarNotificacionLeida = (id) =>
  api.patch(`/comunicacion/notificaciones/${id}/marcar-leido/`);

export const marcarTodasNotificacionesLeidas = () =>
  api.patch("/comunicacion/notificaciones/marcar-todas-leidas/");