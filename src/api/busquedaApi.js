import api from "./axiosConfig";

console.log("BUSQUEDA API CARGADA");

export async function buscarGlobal(texto) {
    console.log("buscarGlobal ejecutándose");

    const { data } = await api.get(
        `/busqueda/?q=${encodeURIComponent(texto)}`
    );

    return data;
}