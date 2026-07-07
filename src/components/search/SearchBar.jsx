import { useState, useRef } from "react";
import * as BusquedaApi from "../../api/busquedaApi";
import { useNavigate } from "react-router-dom";
import styles from "./SearchBar.module.css";

export default function SearchBar() {
  const navigate = useNavigate();

  const [texto, setTexto] = useState("");
  const [resultados, setResultados] = useState([]);

  const timeout = useRef();

  async function buscar(e) {
    const value = e.target.value;

    setTexto(value);

    if (value.length < 2) {
      setResultados([]);
      return;
    }

    clearTimeout(timeout.current);

    timeout.current = setTimeout(async () => {
      try {
        const data = await BusquedaApi.buscarGlobal(value);
        setResultados(data);
      } catch (err) {
        console.error(err);
      }
    }, 300);
  }

  function seleccionar(item) {
    if (item.ruta) {
      navigate(item.ruta);
    } else {
      switch (item.tipo) {
        case "Niño":
          navigate("/ninos");
          break;

        case "Tutor":
          navigate("/tutores");
          break;

        case "Sala":
          navigate("/salas");
          break;

        default:
          break;
      }
    }

    setTexto("");
    setResultados([]);
  }

  return (
    <div className={styles.container}>
      <input
        type="text"
        placeholder="Buscar módulos, niños, tutores..."
        value={texto}
        onChange={buscar}
        className={styles.input}
      />

      {resultados.length > 0 && (
        <div className={styles.lista}>
          {resultados.map((item, index) => (
            <div
              key={index}
              className={styles.item}
              onClick={() => seleccionar(item)}
            >
              <div className={styles.info}>
                <span className={styles.icono}>{item.icono}</span>

                <div>
                  <div className={styles.nombre}>{item.nombre}</div>
                  <div className={styles.tipo}>{item.tipo}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}