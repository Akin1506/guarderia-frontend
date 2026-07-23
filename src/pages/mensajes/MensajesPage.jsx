import { useCallback, useEffect, useRef, useState } from "react";
import { getTutores } from "../../api/tutoresApi";
import { getUsuarios } from "../../api/usuariosApi";
import {
  enviarMensaje,
  getConversacion,
} from "../../api/comunicacionApi";
import { useAuth } from "../../hooks/useAuth";
import styles from "./MensajesPage.module.css";



const normalizarLista = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
};

export default function MensajesPage() {
  const { usuario } = useAuth();

  const [tutores, setTutores] = useState([]);
  const [tutorSeleccionado, setTutorSeleccionado] = useState(null);
  const [mensajes, setMensajes] = useState([]);
  const [texto, setTexto] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [cargandoTutores, setCargandoTutores] = useState(true);
  const [cargandoMensajes, setCargandoMensajes] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  const finalChatRef = useRef(null);

  const cargarTutores = useCallback(async () => {
  setCargandoTutores(true);
  setError("");

  try {
    const [respuestaTutores, respuestaUsuarios] = await Promise.all([
      getTutores(),
      getUsuarios(),
    ]);

    const listaTutores = normalizarLista(respuestaTutores.data);
    const listaUsuarios = normalizarLista(respuestaUsuarios.data);

    console.log("TUTORES RECIBIDOS:", listaTutores);
    console.log("USUARIOS RECIBIDOS:", listaUsuarios);

    const tutoresConUsuario = listaTutores
      .filter((tutor) => tutor.activo !== false)
      .map((tutor) => {
        const usuarioRelacionado = listaUsuarios.find(
          (usuario) =>
            usuario.email?.trim().toLowerCase() ===
            tutor.email?.trim().toLowerCase()
        );

        return {
          ...tutor,
          id_usuario: usuarioRelacionado?.id_usuario,
        };
      })
      .filter((tutor) => tutor.id_usuario);

    console.log("TUTORES CON ID USUARIO:", tutoresConUsuario);

    setTutores(tutoresConUsuario);

    if (tutoresConUsuario.length > 0) {
      setTutorSeleccionado((actual) => {
        if (actual) {
          return (
            tutoresConUsuario.find(
              (tutor) => tutor.id_usuario === actual.id_usuario
            ) ?? tutoresConUsuario[0]
          );
        }

        return tutoresConUsuario[0];
      });
    } else {
      setTutorSeleccionado(null);
    }
  } catch (err) {
    console.error("Error al cargar tutores:", err);
    console.error("Respuesta del backend:", err.response?.data);

    setError(
      err.response?.data?.detail ||
        "No se pudo cargar la lista de tutores."
    );
  } finally {
    setCargandoTutores(false);
  }
  }, []);


  const cargarConversacion = useCallback(async (idUsuario) => {
    if (!idUsuario) return;

    setCargandoMensajes(true);
    setError("");

    try {
      const response = await getConversacion(idUsuario);
      setMensajes(normalizarLista(response.data));
    } catch (err) {
      console.error("Error al cargar conversación:", err);
      setError("No se pudo cargar la conversación.");
      setMensajes([]);
    } finally {
      setCargandoMensajes(false);
    }
  }, []);

  useEffect(() => {
    cargarTutores();
  }, [cargarTutores]);

  useEffect(() => {
    if (!tutorSeleccionado?.id_usuario) return;

    cargarConversacion(tutorSeleccionado.id_usuario);

    const intervalo = setInterval(() => {
      cargarConversacion(tutorSeleccionado.id_usuario);
    }, 5000);

    return () => clearInterval(intervalo);
  }, [tutorSeleccionado, cargarConversacion]);

  useEffect(() => {
    finalChatRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [mensajes]);

  const handleSeleccionarTutor = (tutor) => {
    setTutorSeleccionado(tutor);
    setMensajes([]);
    setTexto("");
    setError("");
  };

  const handleEnviar = async (event) => {
    event.preventDefault();

    const mensajeLimpio = texto.trim();

    if (!mensajeLimpio || !tutorSeleccionado?.id_usuario || enviando) {
      return;
    }

    setEnviando(true);
    setError("");

    try {
      await enviarMensaje({
        id_receptor: tutorSeleccionado.id_usuario,
        mensaje: mensajeLimpio,
      });

      setTexto("");
      await cargarConversacion(tutorSeleccionado.id_usuario);
    } catch (err) {
      console.error("Error al enviar mensaje:", err);

      const detalle =
        err.response?.data?.detail ||
        err.response?.data?.mensaje?.[0] ||
        "No se pudo enviar el mensaje.";

      setError(detalle);
    } finally {
      setEnviando(false);
    }
  };

  const tutoresFiltrados = tutores.filter((tutor) => {
    const termino = busqueda.toLowerCase().trim();

    return (
      tutor.nombre?.toLowerCase().includes(termino) ||
      tutor.email?.toLowerCase().includes(termino)
    );
  });

  const esMensajePropio = (mensaje) =>
    Number(mensaje.id_emisor) === Number(usuario?.id_usuario);

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1>Mensajes</h1>
          <p>Comunicación con los tutores de la guardería</p>
        </div>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      <div className={styles.chatContainer}>
        <aside className={styles.contactsPanel}>
          <div className={styles.contactsHeader}>
            <h2>Tutores</h2>

            <input
              type="search"
              placeholder="Buscar tutor..."
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              className={styles.searchInput}
            />
          </div>

          <div className={styles.contactsList}>
            {cargandoTutores ? (
              <p className={styles.statusText}>Cargando tutores...</p>
            ) : tutoresFiltrados.length === 0 ? (
              <p className={styles.statusText}>
                No se encontraron tutores.
              </p>
            ) : (
              tutoresFiltrados.map((tutor) => (
                <button
                  key={tutor.id_usuario}
                  type="button"
                  className={`${styles.contactItem} ${
                    tutorSeleccionado?.id_usuario === tutor.id_usuario
                      ? styles.contactActive
                      : ""
                  }`}
                  onClick={() => handleSeleccionarTutor(tutor)}
                >
                  <span className={styles.avatar}>
                    {tutor.nombre?.charAt(0)?.toUpperCase() ?? "T"}
                  </span>

                  <span className={styles.contactInfo}>
                    <strong>{tutor.nombre}</strong>
                    <small>{tutor.email}</small>
                  </span>
                </button>
              ))
            )}
          </div>
        </aside>

        <section className={styles.conversationPanel}>
          {!tutorSeleccionado ? (
            <div className={styles.emptyState}>
              <span className={styles.emptyIcon}>💬</span>
              <h2>Selecciona un tutor</h2>
              <p>Elige un tutor para visualizar la conversación.</p>
            </div>
          ) : (
            <>
              <div className={styles.conversationHeader}>
                <span className={styles.avatar}>
                  {tutorSeleccionado.nombre
                    ?.charAt(0)
                    ?.toUpperCase() ?? "T"}
                </span>

                <div>
                  <h2>{tutorSeleccionado.nombre}</h2>
                  <p>{tutorSeleccionado.email}</p>
                </div>
              </div>

              <div className={styles.messagesArea}>
                {cargandoMensajes && mensajes.length === 0 ? (
                  <p className={styles.statusText}>
                    Cargando conversación...
                  </p>
                ) : mensajes.length === 0 ? (
                  <div className={styles.emptyConversation}>
                    <span>💬</span>
                    <h3>Inicia una conversación</h3>
                    <p>
                      Envía un mensaje al tutor seleccionado.
                    </p>
                  </div>
                ) : (
                  mensajes.map((mensaje) => {
                    const propio = esMensajePropio(mensaje);

                    return (
                      <div
                        key={mensaje.id_mensaje}
                        className={`${styles.messageRow} ${
                          propio
                            ? styles.messageRowOwn
                            : styles.messageRowOther
                        }`}
                      >
                        <div
                          className={`${styles.messageBubble} ${
                            propio
                              ? styles.messageOwn
                              : styles.messageOther
                          }`}
                        >
                          <p>{mensaje.mensaje}</p>

                          <span>
                            {new Date(mensaje.fecha).toLocaleString(
                              "es-BO",
                              {
                                day: "2-digit",
                                month: "2-digit",
                                hour: "2-digit",
                                minute: "2-digit",
                              }
                            )}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}

                <div ref={finalChatRef} />
              </div>

              <form
                className={styles.messageForm}
                onSubmit={handleEnviar}
              >
                <input
                  type="text"
                  placeholder="Escribe un mensaje..."
                  value={texto}
                  onChange={(event) => setTexto(event.target.value)}
                  disabled={enviando}
                  maxLength={2000}
                />

                <button
                  type="submit"
                  disabled={!texto.trim() || enviando}
                >
                  {enviando ? "Enviando..." : "Enviar"}
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}