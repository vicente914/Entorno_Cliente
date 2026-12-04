const contenedorPeliculas = document.getElementById("contenedorPeliculas");
const btnBuscar = document.getElementById("btnBuscar");
const inputBuscar = document.getElementById("inputBuscar");
const API_KEY =  '93045f04';
const selectTipo = document.getElementById("selectTipo");

let busquedaActual = ''; //Que pelicula estamos buscando
let paginaActual = 1; //que pagina estamos cargando del scroll 1, 2, 3,.... cada pagina es una nueva tanda
let hayMas = false; //Variable bandera para decir si aun quedan peliculas por cargar
let cargando = false; //Variable bandera para evitar varias peticiones a la vez

let controladorActual = null; //Variable global para guardar el controlador

let temporizadorBusqueda;

let tipoActual = "movie"; //Decidimos si buscamos series o peliculas


function nuevaBusqueda(texto){
    //Cancelamos la petición de una busqueda anterior, si la hay
    if(controladorActual){
        controladorActual.abort();
    }

    //Reiniciamos el estado de la busqueda;
    busquedaActual = texto;
    tipoActual = selectTipo.value;
    paginaActual = 1;
    hayMas = texto.length > 0;
    cargando = false;
    contenedorPeliculas.innerHTML = '';

    if(hayMas){
        cargarPeliculas();
    }
}

async function cargarPeliculas(){
    // Si ya estamos cargando o no quedan resultados, no hacemos nada
    if (cargando || !hayMas) return;

    cargando = true;
    const controlador = new AbortController();
    controladorActual = controlador;

    let datos;
    try{
        //con s= busca por nombre de pelicula, permitiendo mostrar mas de una pelicula
        const url = `https://www.omdbapi.com/?s=${encodeURIComponent(busquedaActual)}&type=${tipoActual}&page=${paginaActual}&apikey=${API_KEY}`;

        const respuesta = await fetch(url, {signal: controlador.signal});
        datos = await respuesta.json();

    }
    catch(error){
        if(error.name === 'AbortError') return;

        console.error("Error al conectar con la API:", error);
        cargando = false;
        if(paginaActual === 1){
            mostrarMensaje("Hubo un error al cargar las peliculas.");
        }

        return;
    }


    //Si todo sale bien se sigue ejecutando este cacho de código
    cargando = false;
    
    if (datos.Response === "False") {
        hayMas = false;
        mostrarMensaje((paginaActual === 1)? 
        `No hay resultados para "${busquedaActual}": ${datos.Error}`
            : 
        `No se pudieron cargar más resultados: ${datos.Error}`);
        return;
    }

        maquetarPeliculas(datos.Search);

        //10 resultados por página
        hayMas = (paginaActual * 10) < Number(datos.totalResults);
        paginaActual++;

        
        comprobarScroll();
}


function maquetarPeliculas(peliculas){
     //iteramos sobre datos.search porque es el array de peliculas
        for(const pelicula of peliculas){
            const contenedor = document.createElement("div");
            contenedor.classList.add("pelicula");

            for(const [atributo, valor] of Object.entries(pelicula)){
                //Si el atributo es el poster, creamos la imagen y la añadimos al div
                if (atributo === "Poster") {
                    const img = document.createElement("img");
                    
                    //Devolvemos imagen por defecto en caso de que no no tenga imagen la pelicula
                    img.src = valor === "N/A" ? "https://via.placeholder.com/300x450?text=Sin+poster":valor;
                    img.alt = pelicula.Title;
                    contenedor.appendChild(img);
                }
                //en caso de ser otro atributo, añadimos al div la informacion como
                //de manera normal con parrafos
                else{
                    const p = document.createElement("p");
                    p.textContent = `${atributo}: ${valor}`;
                    contenedor.appendChild(p);
                }
            }
            contenedorPeliculas.appendChild(contenedor);
        }
}


function mostrarMensaje(mensaje){
    let p = document.createElement('p');
    p.textContent = mensaje;
    contenedorPeliculas.appendChild(p);
}

function comprobarScroll(){
    const cercaDelFinal =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 100;

    if (cercaDelFinal) {
        cargarPeliculas(); // ya comprueba "cargando" y "hayMas"
    }
}


//Busca peliculas que tengan el nombre escrito en el buscador
btnBuscar.addEventListener("click", () => {
    clearTimeout(temporizadorBusqueda);
    const texto = inputBuscar.value.trim();
    if (texto) nuevaBusqueda(texto);
});



//Busca 
inputBuscar.addEventListener("input", () => {
    //Cancelamos el temporizador anterior si el usuario sigue escribiendo
    clearTimeout(temporizadorBusqueda);

    // Iniciamos un nuevo temporizador
    temporizadorBusqueda = setTimeout(() => {
        // Si el input está vacío, podríamos limpiar la pantalla o buscar "star wars"
            nuevaBusqueda(inputBuscar.value.trim());
    }, 500); // 500ms de espera
});

selectTipo.addEventListener("change", ()=>{
    const texto = inputBuscar.value.trim();

    if(texto) nuevaBusqueda(texto);
});

window.addEventListener('scroll', comprobarScroll);