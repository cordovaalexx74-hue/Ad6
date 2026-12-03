--
-- PostgreSQL database dump
--

\restrict 0F4hNWrk1cQGP58xJpm981M5g1PnytKKSM3YhFFcFyXmWdmUZHR82NlKrdpgjdj

-- Dumped from database version 18.3
-- Dumped by pg_dump version 18.3

-- Started on 2026-10-22 23:54:10

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- TOC entry 246 (class 1255 OID 132135)
-- Name: fn_actualizar_cupos_tour(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_actualizar_cupos_tour() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Resta los cupos disponibles del tour según la cantidad reservada
    UPDATE public.tour
    SET cupos_disponibles = cupos_disponibles - NEW.cantidad_cupos
    WHERE idtour = NEW.idtour;

    RETURN NEW;
END;
$$;


ALTER FUNCTION public.fn_actualizar_cupos_tour() OWNER TO postgres;

--
-- TOC entry 252 (class 1255 OID 139480)
-- Name: fn_calcular_total_tour(integer, integer); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_calcular_total_tour(p_idtour integer, p_cantidad_cupos integer) RETURNS numeric
    LANGUAGE plpgsql
    AS $$
DECLARE
  v_precio NUMERIC(10,2);
  v_subtotal NUMERIC(10,2);
  v_total NUMERIC(10,2);
BEGIN
  SELECT precio INTO v_precio
  FROM public.tour
  WHERE idtour = p_idtour;

  IF v_precio IS NULL THEN
    RAISE EXCEPTION 'El tour % no existe', p_idtour;
  END IF;

  IF p_cantidad_cupos IS NULL OR p_cantidad_cupos <= 0 THEN
    RAISE EXCEPTION 'La cantidad de cupos debe ser mayor a cero';
  END IF;

  v_subtotal := v_precio * p_cantidad_cupos;
  v_total := ROUND(v_subtotal * 1.15, 2);

  RETURN v_total;
END;
$$;


ALTER FUNCTION public.fn_calcular_total_tour(p_idtour integer, p_cantidad_cupos integer) OWNER TO postgres;

--
-- TOC entry 247 (class 1255 OID 132136)
-- Name: fn_estadisticas_asociado(integer); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_estadisticas_asociado(p_idusuario integer) RETURNS TABLE(total_tours bigint, cupos_ocupados numeric, ingresos_estimados numeric)
    LANGUAGE sql
    AS $$
    SELECT
        COUNT(idtour) AS total_tours,
        COALESCE(SUM(cupos_totales - cupos_disponibles), 0) AS cupos_ocupados,
        COALESCE(SUM((cupos_totales - cupos_disponibles) * precio), 0) AS ingresos_estimados
    FROM tour
    WHERE idasociado = fn_resolver_idasociado(p_idusuario);
$$;


ALTER FUNCTION public.fn_estadisticas_asociado(p_idusuario integer) OWNER TO postgres;

--
-- TOC entry 248 (class 1255 OID 132137)
-- Name: fn_reportes_sistema(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_reportes_sistema() RETURNS json
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_resultado json;
BEGIN
    SELECT json_build_object(
        'totalAgencias', (SELECT COUNT(*) FROM agencia_turistica),
        'totalTours', (SELECT COUNT(*) FROM tour),
        'totalDestinos', (SELECT COUNT(*) FROM destino),
        'usuariosPorRol', (
            SELECT COALESCE(json_agg(json_build_object('rol', rol, 'total', total)), '[]'::json)
            FROM (
                SELECT rol, COUNT(*) AS total
                FROM personal_interno
                GROUP BY rol
            ) sub
        )
    ) INTO v_resultado;

    RETURN v_resultado;
END;
$$;


ALTER FUNCTION public.fn_reportes_sistema() OWNER TO postgres;

--
-- TOC entry 249 (class 1255 OID 132138)
-- Name: fn_resolver_agencia_verificador(integer); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_resolver_agencia_verificador(p_id integer) RETURNS integer
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_idasociado integer;
BEGIN
    SELECT idasociado INTO v_idasociado
    FROM personal_interno
    WHERE idusuario = p_id AND rol = 'verificador';

    IF FOUND AND v_idasociado IS NOT NULL THEN
        RETURN v_idasociado;
    ELSE
        RETURN p_id;
    END IF;
END;
$$;


ALTER FUNCTION public.fn_resolver_agencia_verificador(p_id integer) OWNER TO postgres;

--
-- TOC entry 250 (class 1255 OID 132139)
-- Name: fn_resolver_idasociado(integer); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_resolver_idasociado(p_idusuario integer) RETURNS integer
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_idasociado integer;
BEGIN
    SELECT idasociado INTO v_idasociado
    FROM personal_interno
    WHERE idusuario = p_idusuario;

    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    IF v_idasociado IS NOT NULL THEN
        RETURN v_idasociado;
    ELSE
        RETURN p_idusuario;
    END IF;
END;
$$;


ALTER FUNCTION public.fn_resolver_idasociado(p_idusuario integer) OWNER TO postgres;

--
-- TOC entry 251 (class 1255 OID 132140)
-- Name: sp_registrar_reserva(integer, integer, integer, numeric, character varying); Type: PROCEDURE; Schema: public; Owner: postgres
--

CREATE PROCEDURE public.sp_registrar_reserva(IN p_idcliente integer, IN p_idtour integer, IN p_cantidad_cupos integer, IN p_total_pago numeric, IN p_codigo_qr character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Insertar la reserva (el trigger creado arriba se encargará de restar los cupos solo)
    INSERT INTO public.reserva (idcliente, idtour, cantidad_cupos, total_pago, estado, codigo_qr, fecha_reserva)
    VALUES (p_idcliente, p_idtour, p_cantidad_cupos, p_total_pago, 'Pagado', p_codigo_qr, NOW());
    
END;
$$;


ALTER PROCEDURE public.sp_registrar_reserva(IN p_idcliente integer, IN p_idtour integer, IN p_cantidad_cupos integer, IN p_total_pago numeric, IN p_codigo_qr character varying) OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 219 (class 1259 OID 132141)
-- Name: agencia_turistica; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.agencia_turistica (
    idasociado integer CONSTRAINT asociados_idasociado_not_null NOT NULL,
    nombreempresa character varying(150) CONSTRAINT asociados_nombreempresa_not_null NOT NULL,
    representante character varying(100) CONSTRAINT asociados_representante_not_null NOT NULL,
    ruc character varying(13) CONSTRAINT asociados_ruc_not_null NOT NULL,
    estado_verificacion character varying(30) DEFAULT 'Pendiente'::character varying CONSTRAINT asociados_estado_verificacion_not_null NOT NULL,
    fecha_registro date DEFAULT CURRENT_DATE,
    correo character varying(150)
);


ALTER TABLE public.agencia_turistica OWNER TO postgres;

--
-- TOC entry 220 (class 1259 OID 132151)
-- Name: agencia_turistica_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.agencia_turistica_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.agencia_turistica_id_seq OWNER TO postgres;

--
-- TOC entry 5177 (class 0 OID 0)
-- Dependencies: 220
-- Name: agencia_turistica_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.agencia_turistica_id_seq OWNED BY public.agencia_turistica.idasociado;


--
-- TOC entry 221 (class 1259 OID 132152)
-- Name: clasificacion; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.clasificacion (
    idclasificacion integer NOT NULL,
    nombre character varying(50) NOT NULL,
    descripcion text,
    imagen character varying(255)
);


ALTER TABLE public.clasificacion OWNER TO postgres;

--
-- TOC entry 222 (class 1259 OID 132159)
-- Name: clasificacion_idclasificacion_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.clasificacion_idclasificacion_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.clasificacion_idclasificacion_seq OWNER TO postgres;

--
-- TOC entry 5178 (class 0 OID 0)
-- Dependencies: 222
-- Name: clasificacion_idclasificacion_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.clasificacion_idclasificacion_seq OWNED BY public.clasificacion.idclasificacion;


--
-- TOC entry 223 (class 1259 OID 132160)
-- Name: cliente; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.cliente (
    idcliente integer NOT NULL,
    nombre character varying(100) NOT NULL,
    apellido character varying(100) NOT NULL,
    correo character varying(100) NOT NULL,
    contrasena character varying(255) NOT NULL,
    telefono character varying(15),
    fecha_registro timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.cliente OWNER TO postgres;

--
-- TOC entry 224 (class 1259 OID 132171)
-- Name: cliente_idcliente_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.cliente_idcliente_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.cliente_idcliente_seq OWNER TO postgres;

--
-- TOC entry 5179 (class 0 OID 0)
-- Dependencies: 224
-- Name: cliente_idcliente_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.cliente_idcliente_seq OWNED BY public.cliente.idcliente;


--
-- TOC entry 225 (class 1259 OID 132172)
-- Name: destino; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.destino (
    iddestino integer NOT NULL,
    provincia character varying(100) NOT NULL,
    ciudad character varying(100) NOT NULL,
    descripcion text,
    clima character varying(50)
);


ALTER TABLE public.destino OWNER TO postgres;

--
-- TOC entry 226 (class 1259 OID 132180)
-- Name: destino_iddestino_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.destino_iddestino_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.destino_iddestino_seq OWNER TO postgres;

--
-- TOC entry 5180 (class 0 OID 0)
-- Dependencies: 226
-- Name: destino_iddestino_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.destino_iddestino_seq OWNED BY public.destino.iddestino;


--
-- TOC entry 227 (class 1259 OID 132181)
-- Name: imagen_tour; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.imagen_tour (
    idimagen integer NOT NULL,
    idtour integer NOT NULL,
    ruta_imagen character varying(255) NOT NULL,
    es_principal boolean DEFAULT false NOT NULL
);


ALTER TABLE public.imagen_tour OWNER TO postgres;

--
-- TOC entry 228 (class 1259 OID 132189)
-- Name: imagen_tour_idimagen_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.imagen_tour_idimagen_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.imagen_tour_idimagen_seq OWNER TO postgres;

--
-- TOC entry 5181 (class 0 OID 0)
-- Dependencies: 228
-- Name: imagen_tour_idimagen_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.imagen_tour_idimagen_seq OWNED BY public.imagen_tour.idimagen;


--
-- TOC entry 229 (class 1259 OID 132190)
-- Name: opinion; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.opinion (
    idopinion integer NOT NULL,
    idreserva integer NOT NULL,
    calificacion integer NOT NULL,
    comentario text,
    fecha_comentario timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT opinion_calificacion_check CHECK (((calificacion >= 1) AND (calificacion <= 5)))
);


ALTER TABLE public.opinion OWNER TO postgres;

--
-- TOC entry 230 (class 1259 OID 132200)
-- Name: opinion_idopinion_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.opinion_idopinion_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.opinion_idopinion_seq OWNER TO postgres;

--
-- TOC entry 5182 (class 0 OID 0)
-- Dependencies: 230
-- Name: opinion_idopinion_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.opinion_idopinion_seq OWNED BY public.opinion.idopinion;


--
-- TOC entry 231 (class 1259 OID 132201)
-- Name: personal_interno; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.personal_interno (
    idusuario integer CONSTRAINT usuario_idusuario_not_null NOT NULL,
    nombre character varying(100) CONSTRAINT usuario_nombre_not_null NOT NULL,
    correo character varying(150) CONSTRAINT usuario_correo_not_null NOT NULL,
    "contraseña" character varying(255) CONSTRAINT "usuario_contraseña_not_null" NOT NULL,
    metodo_registro character varying(50) DEFAULT 'Formulario'::character varying CONSTRAINT usuario_metodo_registro_not_null NOT NULL,
    fecha_nacimiento date,
    fecha_registro timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    rol character varying(50),
    idasociado integer
);


ALTER TABLE public.personal_interno OWNER TO postgres;

--
-- TOC entry 232 (class 1259 OID 132213)
-- Name: personal_interno_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.personal_interno_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.personal_interno_id_seq OWNER TO postgres;

--
-- TOC entry 5183 (class 0 OID 0)
-- Dependencies: 232
-- Name: personal_interno_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.personal_interno_id_seq OWNED BY public.personal_interno.idusuario;


--
-- TOC entry 233 (class 1259 OID 132214)
-- Name: reserva; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.reserva (
    idreserva integer NOT NULL,
    idtour integer NOT NULL,
    cantidad_cupos integer NOT NULL,
    total_pago numeric(10,2) NOT NULL,
    estado character varying(30) DEFAULT 'Activo'::character varying NOT NULL,
    codigo_qr character varying(255) NOT NULL,
    fecha_reserva timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    idcliente integer NOT NULL,
    CONSTRAINT reserva_cantidad_cupos_check CHECK ((cantidad_cupos > 0))
);


ALTER TABLE public.reserva OWNER TO postgres;

--
-- TOC entry 234 (class 1259 OID 132227)
-- Name: reserva_idreserva_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.reserva_idreserva_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.reserva_idreserva_seq OWNER TO postgres;

--
-- TOC entry 5184 (class 0 OID 0)
-- Dependencies: 234
-- Name: reserva_idreserva_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.reserva_idreserva_seq OWNED BY public.reserva.idreserva;


--
-- TOC entry 235 (class 1259 OID 132228)
-- Name: suspension_tour; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.suspension_tour (
    idsuspension integer NOT NULL,
    idtour integer NOT NULL,
    motivo text NOT NULL,
    fecha_suspension timestamp without time zone DEFAULT now() NOT NULL,
    texto_apelacion text,
    fecha_apelacion timestamp without time zone,
    fecha_habilitacion timestamp without time zone
);


ALTER TABLE public.suspension_tour OWNER TO postgres;

--
-- TOC entry 236 (class 1259 OID 132238)
-- Name: suspension_tour_idsuspension_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.suspension_tour_idsuspension_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.suspension_tour_idsuspension_seq OWNER TO postgres;

--
-- TOC entry 5185 (class 0 OID 0)
-- Dependencies: 236
-- Name: suspension_tour_idsuspension_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.suspension_tour_idsuspension_seq OWNED BY public.suspension_tour.idsuspension;


--
-- TOC entry 237 (class 1259 OID 132239)
-- Name: tour; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tour (
    idtour integer NOT NULL,
    idasociado integer NOT NULL,
    idclasificacion integer,
    nombre character varying(150) NOT NULL,
    descripcion text,
    cupos_totales integer NOT NULL,
    cupos_disponibles integer NOT NULL,
    precio numeric(10,2) NOT NULL,
    fecha_inicio timestamp without time zone NOT NULL,
    fecha_retorno timestamp without time zone NOT NULL,
    ubicacion_maps text,
    estado character varying(30) DEFAULT 'Disponible'::character varying NOT NULL,
    iddestino integer
);


ALTER TABLE public.tour OWNER TO postgres;

--
-- TOC entry 238 (class 1259 OID 132254)
-- Name: tour_idtour_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.tour_idtour_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.tour_idtour_seq OWNER TO postgres;

--
-- TOC entry 5186 (class 0 OID 0)
-- Dependencies: 238
-- Name: tour_idtour_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.tour_idtour_seq OWNED BY public.tour.idtour;


--
-- TOC entry 239 (class 1259 OID 132255)
-- Name: vista_apelaciones_tours; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.vista_apelaciones_tours AS
 SELECT s.idsuspension,
    s.idtour,
    s.motivo,
    s.fecha_suspension,
    s.texto_apelacion,
    s.fecha_apelacion,
    t.nombre AS nombre_tour,
    a.nombreempresa,
    a.correo AS correo_agencia
   FROM ((public.suspension_tour s
     JOIN public.tour t ON ((t.idtour = s.idtour)))
     JOIN public.agencia_turistica a ON ((a.idasociado = t.idasociado)))
  WHERE ((s.fecha_habilitacion IS NULL) AND (s.texto_apelacion IS NOT NULL));


ALTER VIEW public.vista_apelaciones_tours OWNER TO postgres;

--
-- TOC entry 240 (class 1259 OID 132260)
-- Name: vista_pasajeros_reserva; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.vista_pasajeros_reserva AS
 SELECT r.idreserva,
    r.idtour,
    concat(c.nombre, ' ', c.apellido) AS nombre_pasajero,
    c.correo,
    r.cantidad_cupos,
    r.estado
   FROM (public.reserva r
     JOIN public.cliente c ON ((r.idcliente = c.idcliente)));


ALTER VIEW public.vista_pasajeros_reserva OWNER TO postgres;

--
-- TOC entry 241 (class 1259 OID 132265)
-- Name: vista_resenas_agencia; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.vista_resenas_agencia AS
 SELECT t.idasociado,
    o.idopinion,
    o.calificacion,
    o.comentario,
    o.fecha_comentario,
    t.nombre AS nombre_tour
   FROM ((public.opinion o
     JOIN public.reserva r ON ((o.idreserva = r.idreserva)))
     JOIN public.tour t ON ((r.idtour = t.idtour)));


ALTER VIEW public.vista_resenas_agencia OWNER TO postgres;

--
-- TOC entry 242 (class 1259 OID 132270)
-- Name: vista_reservas_cliente; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.vista_reservas_cliente AS
 SELECT r.idreserva,
    r.idtour,
    r.cantidad_cupos,
    r.total_pago,
    r.estado,
    r.codigo_qr,
    r.fecha_reserva,
    r.idcliente,
    t.nombre AS nombre_tour
   FROM (public.reserva r
     JOIN public.tour t ON ((r.idtour = t.idtour)));


ALTER VIEW public.vista_reservas_cliente OWNER TO postgres;

--
-- TOC entry 243 (class 1259 OID 132275)
-- Name: vista_solicitudes_pendientes; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.vista_solicitudes_pendientes AS
 SELECT idasociado,
    nombreempresa,
    representante,
    ruc,
    estado_verificacion,
    fecha_registro,
    correo
   FROM public.agencia_turistica
  WHERE (lower((estado_verificacion)::text) = 'pendiente'::text);


ALTER VIEW public.vista_solicitudes_pendientes OWNER TO postgres;

--
-- TOC entry 244 (class 1259 OID 132279)
-- Name: vista_tours_completo; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.vista_tours_completo AS
 SELECT t.idtour,
    t.idasociado,
    t.idclasificacion,
    t.nombre,
    t.descripcion,
    t.cupos_totales,
    t.cupos_disponibles,
    t.precio,
    t.fecha_inicio,
    t.fecha_retorno,
    t.ubicacion_maps,
    t.estado,
    t.iddestino,
    d.ciudad AS destino_ciudad,
    d.provincia AS destino_provincia,
    a.nombreempresa,
    s.motivo AS motivo_suspension,
    s.texto_apelacion,
    s.fecha_suspension,
    COALESCE(( SELECT json_agg(json_build_object('idimagen', i.idimagen, 'ruta_imagen', i.ruta_imagen, 'es_principal', i.es_principal)) AS json_agg
           FROM public.imagen_tour i
          WHERE (i.idtour = t.idtour)), '[]'::json) AS imagenes,
    COALESCE(( SELECT json_agg(json_build_object('idopinion', o.idopinion, 'idcliente', r.idcliente, 'calificacion', o.calificacion, 'comentario', o.comentario, 'fecha_comentario', o.fecha_comentario, 'nombre_usuario', (((c.nombre)::text || ' '::text) || (c.apellido)::text))) AS json_agg
           FROM ((public.opinion o
             JOIN public.reserva r ON ((o.idreserva = r.idreserva)))
             JOIN public.cliente c ON ((r.idcliente = c.idcliente)))
          WHERE (r.idtour = t.idtour)), '[]'::json) AS opiniones
   FROM (((public.tour t
     LEFT JOIN public.destino d ON ((t.iddestino = d.iddestino)))
     LEFT JOIN public.agencia_turistica a ON ((t.idasociado = a.idasociado)))
     LEFT JOIN public.suspension_tour s ON (((s.idtour = t.idtour) AND (s.fecha_habilitacion IS NULL))));


ALTER VIEW public.vista_tours_completo OWNER TO postgres;

--
-- TOC entry 245 (class 1259 OID 132284)
-- Name: vista_usuarios_sistema; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.vista_usuarios_sistema AS
 SELECT u.idusuario,
    u.nombre,
    u.correo,
    u.rol,
    u.metodo_registro,
    u.fecha_registro,
    u.idasociado,
    a.nombreempresa AS nombre_agencia
   FROM (public.personal_interno u
     LEFT JOIN public.agencia_turistica a ON ((u.idasociado = a.idasociado)));


ALTER VIEW public.vista_usuarios_sistema OWNER TO postgres;

--
-- TOC entry 4936 (class 2604 OID 132288)
-- Name: agencia_turistica idasociado; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.agencia_turistica ALTER COLUMN idasociado SET DEFAULT nextval('public.agencia_turistica_id_seq'::regclass);


--
-- TOC entry 4939 (class 2604 OID 132289)
-- Name: clasificacion idclasificacion; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.clasificacion ALTER COLUMN idclasificacion SET DEFAULT nextval('public.clasificacion_idclasificacion_seq'::regclass);


--
-- TOC entry 4940 (class 2604 OID 132290)
-- Name: cliente idcliente; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cliente ALTER COLUMN idcliente SET DEFAULT nextval('public.cliente_idcliente_seq'::regclass);


--
-- TOC entry 4942 (class 2604 OID 132291)
-- Name: destino iddestino; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.destino ALTER COLUMN iddestino SET DEFAULT nextval('public.destino_iddestino_seq'::regclass);


--
-- TOC entry 4943 (class 2604 OID 132292)
-- Name: imagen_tour idimagen; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.imagen_tour ALTER COLUMN idimagen SET DEFAULT nextval('public.imagen_tour_idimagen_seq'::regclass);


--
-- TOC entry 4945 (class 2604 OID 132293)
-- Name: opinion idopinion; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.opinion ALTER COLUMN idopinion SET DEFAULT nextval('public.opinion_idopinion_seq'::regclass);


--
-- TOC entry 4947 (class 2604 OID 132294)
-- Name: personal_interno idusuario; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.personal_interno ALTER COLUMN idusuario SET DEFAULT nextval('public.personal_interno_id_seq'::regclass);


--
-- TOC entry 4950 (class 2604 OID 132295)
-- Name: reserva idreserva; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reserva ALTER COLUMN idreserva SET DEFAULT nextval('public.reserva_idreserva_seq'::regclass);


--
-- TOC entry 4953 (class 2604 OID 132296)
-- Name: suspension_tour idsuspension; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.suspension_tour ALTER COLUMN idsuspension SET DEFAULT nextval('public.suspension_tour_idsuspension_seq'::regclass);


--
-- TOC entry 4955 (class 2604 OID 132297)
-- Name: tour idtour; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tour ALTER COLUMN idtour SET DEFAULT nextval('public.tour_idtour_seq'::regclass);


--
-- TOC entry 5152 (class 0 OID 132141)
-- Dependencies: 219
-- Data for Name: agencia_turistica; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.agencia_turistica (idasociado, nombreempresa, representante, ruc, estado_verificacion, fecha_registro, correo) FROM stdin;
1	Andes Legend Tours	Ing. Paola Zambrano	0190123456001	Aprobado	2026-08-02	contacto@andeslegend.com
2	Galápagos Wild Expeditions	Lcdo. Marco Peñafiel	0992345678001	Aprobado	2026-08-02	info@galapagoswild.com
3	Amazonia Explorer Cía. Ltda.	Dra. Fernanda Alvarado	1503456789001	Aprobado	2026-08-02	ventas@amazoniaexplorer.com
4	Costa Pacífico Tours	Sr. Bryan Cedeño	1304567890001	Aprobado	2026-08-02	reservas@costapacifico.com
5	Sierra Volcanes Turismo	Ab. Daniela Yépez	1705678901001	Pendiente	2026-08-02	info@sierravolcanes.com
\.


--
-- TOC entry 5154 (class 0 OID 132152)
-- Dependencies: 221
-- Data for Name: clasificacion; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.clasificacion (idclasificacion, nombre, descripcion, imagen) FROM stdin;
1	Playa y Sol	Destinos costeros, balnearios y actividades marítimas.	assets/categories/playa.jpg
2	Montaña y Aventura	Senderismo, escalada y excursiones en elevaciones o volcanes.	assets/categories/aventura.jpg
3	Naturaleza y Bosque	Ecoturismo en reservas ecológicas, manglares y avistamiento de fauna.	assets/categories/naturaleza.jpg
4	Cultural e Historico	Recorridos por centros históricos, museos y pueblos tradicionales.	assets/categories/cultura.jpg
5	Fluvial y Rios	Balnearios de agua dulce, cascadas y deportes de río.	assets/categories/rios.jpg
\.


--
-- TOC entry 5156 (class 0 OID 132160)
-- Dependencies: 223
-- Data for Name: cliente; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.cliente (idcliente, nombre, apellido, correo, contrasena, telefono, fecha_registro) FROM stdin;
2	María	Torres	maria.torres@gmail.com	$2b$10$crrX191tDJhml6uX6uZkbuahphc73urulNpbxewsnqiSNDvzg3dIi	0991234562	2026-08-02 13:56:09.755368
3	Carlos	Vera	carlos.vera@gmail.com	$2b$10$crrX191tDJhml6uX6uZkbuahphc73urulNpbxewsnqiSNDvzg3dIi	0991234563	2026-08-02 13:56:09.755368
4	Ana	Salinas	ana.salinas@gmail.com	$2b$10$crrX191tDJhml6uX6uZkbuahphc73urulNpbxewsnqiSNDvzg3dIi	0991234564	2026-08-02 13:56:09.755368
5	Luis	Ramírez	luis.ramirez@gmail.com	$2b$10$crrX191tDJhml6uX6uZkbuahphc73urulNpbxewsnqiSNDvzg3dIi	0991234565	2026-08-02 13:56:09.755368
6	Sofía	Chávez	sofia.chavez@gmail.com	$2b$10$crrX191tDJhml6uX6uZkbuahphc73urulNpbxewsnqiSNDvzg3dIi	0991234566	2026-08-02 13:56:09.755368
1	Patricio	Diaz	Patricio.diazzz@gmail.com	$2b$10$crrX191tDJhml6uX6uZkbuahphc73urulNpbxewsnqiSNDvzg3dIi	0991234561	2026-08-02 13:56:09.755368
7	Cristopher	Macas	cristophermacas27@gmail.com	$2b$10$D99AjoPy.7veBF/.aNowy.1QzsLuPQL50VEBw.EuusqUCSc7wc/SK	\N	2026-08-04 19:40:11.695552
8	Luis	Mendez	pepito123@gmail.com	$2b$10$uHjfP4E9sB7O5kgQvzwMp.K7L2QcRFh1.BzpDm./Aswijx0bNmt/e	\N	2026-08-05 22:33:14.333279
\.


--
-- TOC entry 5158 (class 0 OID 132172)
-- Dependencies: 225
-- Data for Name: destino; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.destino (iddestino, provincia, ciudad, descripcion, clima) FROM stdin;
1	Pichincha	Quito	Capital del Ecuador, centro histórico Patrimonio de la Humanidad.	Templado-Frío
2	Guayas	Guayaquil	Principal puerto y ciudad más poblada del país.	Cálido / Húmedo
3	Azuay	Cuenca	Patrimonio cultural con arquitectura colonial icónica.	Templado
4	Manabí	Portoviejo	Capital manabita, cuna de la cultura Chachi y agroindustria.	Cálido
5	El Oro	Machala	Capital bananera del Ecuador, cercana a playas del Pacífico.	Cálido / Tropical
6	Tungurahua	Ambato	Ciudad de las flores, frutas y del pan, rodeada de valles.	Templado
7	Imbabura	Ibarra	Conocida como "la ciudad blanca", cerca de lagunas andinas.	Templado
8	Chimborazo	Riobamba	Punto de partida hacia el volcán Chimborazo, el más alto del país.	Frío / Alta Montaña
9	Cotopaxi	Latacunga	Parque Nacional de alta montaña ideal para andinismo.	Frío / Alta Montaña
10	Loja	Loja	Cuna de la música y cultura lojana, puerta al sur andino.	Templado
11	Los Ríos	Babahoyo	Ciudad fluvial rodeada de plantaciones agrícolas.	Cálido / Húmedo
12	Esmeraldas	Esmeraldas	Provincia verde con playas del norte del Pacífico ecuatoriano.	Cálido / Tropical
13	Carchi	Tulcán	Ciudad fronteriza famosa por su cementerio-jardín topiario.	Frío
14	Cañar	Azogues	Ciudad de tradición sombrerera junto al cerro Abuga.	Templado
15	Bolívar	Guaranda	Conocida como la "ciudad de las siete colinas".	Templado / Frío
16	Santa Elena	Santa Elena	Capital de la provincia costera, cerca de balnearios famosos.	Cálido
17	Santo Domingo de los Tsáchilas	Santo Domingo	Cruce comercial entre la Sierra y la Costa.	Cálido / Húmedo
18	Napo	Tena	Puerta de entrada a la Amazonía, deportes de río y selva.	Cálido / Húmedo
19	Pastaza	Puyo	Ciudad amazónica rodeada de bosque tropical y ríos.	Cálido / Húmedo
20	Morona Santiago	Macas	Ciudad amazónica al pie de la cordillera del Cóndor.	Cálido / Húmedo
21	Zamora Chinchipe	Zamora	Tierra de cascadas y biodiversidad amazónica del sur.	Cálido / Húmedo
22	Sucumbíos	Nueva Loja (Lago Agrio)	Centro petrolero y puerta a la Reserva Cuyabeno.	Cálido / Húmedo
23	Orellana	El Coca (Pto. Fco. de Orellana)	Punto de partida fluvial hacia el Parque Yasuní.	Cálido / Húmedo
24	Galápagos	Puerto Baquerizo Moreno	Capital insular, punto de partida para explorar las islas.	Templado / Marino
25	Tungurahua	Baños de Agua Santa	Ciudad de aventura, cascadas y la mítica Casa del Árbol.	Templado
26	Manabí	Manta	Principal puerto pesquero y playas de aguas cálidas.	Cálido
27	Santa Elena	Montañita	Icónico pueblo surfista de la costa ecuatoriana.	Cálido
28	Santa Elena	Salinas	Balneario y marina más exclusiva de la costa.	Cálido
29	Imbabura	Otavalo	Famoso mercado indígena de artesanías textiles.	Templado
30	Pichincha	Mindo	Bosque nublado, observación de aves y mariposas.	Templado / Húmedo
\.


--
-- TOC entry 5160 (class 0 OID 132181)
-- Dependencies: 227
-- Data for Name: imagen_tour; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.imagen_tour (idimagen, idtour, ruta_imagen, es_principal) FROM stdin;
11	6	/uploads/1785697699884-908177774.jpeg	t
12	3	/uploads/1785697834931-881999361.jpg	t
13	8	/uploads/1785697952075-444902118.webp	t
14	4	/uploads/1785698250250-593585614.avif	f
15	5	/uploads/1785698496844-827764536.jpg	t
16	7	/uploads/1785698603627-936104616.jpg	t
17	1	/uploads/1785698792045-15455991.webp	t
18	1	/uploads/1785698792045-621000343.jpg	f
19	2	/uploads/1785698888395-705846329.jpg	t
\.


--
-- TOC entry 5162 (class 0 OID 132190)
-- Dependencies: 229
-- Data for Name: opinion; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.opinion (idopinion, idreserva, calificacion, comentario, fecha_comentario) FROM stdin;
1	1	5	Excelente recorrido por Quito, el guía muy profesional y puntual.	2026-08-02 13:56:09.755368
2	2	4	Cuenca es hermosa, aunque la caminata fue un poco larga.	2026-08-02 13:56:09.755368
3	4	5	Montañita espectacular, la clase de surf superó mis expectativas.	2026-08-02 13:56:09.755368
4	5	4	Baños tiene actividades para todos los gustos, muy recomendado.	2026-08-02 13:56:09.755368
\.


--
-- TOC entry 5164 (class 0 OID 132201)
-- Dependencies: 231
-- Data for Name: personal_interno; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.personal_interno (idusuario, nombre, correo, "contraseña", metodo_registro, fecha_nacimiento, fecha_registro, rol, idasociado) FROM stdin;
1	Paola Zambrano	admin@andeslegend.com	$2b$10$crrX191tDJhml6uX6uZkbuahphc73urulNpbxewsnqiSNDvzg3dIi	manual	1985-03-10	2026-08-02 13:56:09.755368	asociado	1
2	Marco Peñafiel	admin@galapagoswild.com	$2b$10$crrX191tDJhml6uX6uZkbuahphc73urulNpbxewsnqiSNDvzg3dIi	manual	1982-11-22	2026-08-02 13:56:09.755368	asociado	2
3	Fernanda Alvarado	admin@amazoniaexplorer.com	$2b$10$crrX191tDJhml6uX6uZkbuahphc73urulNpbxewsnqiSNDvzg3dIi	manual	1990-07-05	2026-08-02 13:56:09.755368	asociado	3
4	Bryan Cedeño	admin@costapacifico.com	$2b$10$crrX191tDJhml6uX6uZkbuahphc73urulNpbxewsnqiSNDvzg3dIi	manual	1988-01-18	2026-08-02 13:56:09.755368	asociado	4
5	Daniela Yépez	admin@sierravolcanes.com	$2b$10$crrX191tDJhml6uX6uZkbuahphc73urulNpbxewsnqiSNDvzg3dIi	manual	1993-09-27	2026-08-02 13:56:09.755368	asociado	5
6	Ricardo Salinas	verificador@andeslegend.com	$2b$10$crrX191tDJhml6uX6uZkbuahphc73urulNpbxewsnqiSNDvzg3dIi	manual	1991-04-14	2026-08-02 13:56:09.755368	verificador	1
7	Gabriela Ortiz	verificador@galapagoswild.com	$2b$10$crrX191tDJhml6uX6uZkbuahphc73urulNpbxewsnqiSNDvzg3dIi	manual	1994-02-08	2026-08-02 13:56:09.755368	verificador	2
8	Andres Chamorro	verificador@amazoniaexplorer.com	$2b$10$crrX191tDJhml6uX6uZkbuahphc73urulNpbxewsnqiSNDvzg3dIi	manual	1989-10-30	2026-08-02 13:56:09.755368	verificador	3
9	Super Admin	superadmin@touristiq.com	$2b$10$crrX191tDJhml6uX6uZkbuahphc73urulNpbxewsnqiSNDvzg3dIi	sistema	1990-01-01	2026-08-02 13:56:09.755368	superadmin	\N
\.


--
-- TOC entry 5166 (class 0 OID 132214)
-- Dependencies: 233
-- Data for Name: reserva; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.reserva (idreserva, idtour, cantidad_cupos, total_pago, estado, codigo_qr, fecha_reserva, idcliente) FROM stdin;
1	1	2	50.00	Asistió	QR-EC0001TQ	2026-08-02 13:56:09.755368	1
2	3	1	30.00	Asistió	QR-EC0002TQ	2026-08-02 13:56:09.755368	2
3	4	2	700.00	Pagado	QR-EC0003TQ	2026-08-02 13:56:09.755368	3
4	5	3	120.00	Asistió	QR-EC0004TQ	2026-08-02 13:56:09.755368	4
5	2	1	45.00	Asistió	QR-EC0005TQ	2026-08-02 13:56:09.755368	5
6	7	2	70.00	Pagado	QR-EC0006TQ	2026-08-02 13:56:09.755368	6
8	4	1	402.50	Pagado	QR-2DCE8C5A203C	2026-08-04 19:34:01.463169	2
9	5	1	46.00	Pagado	QR-E9D8B1147177	2026-08-04 19:43:11.574182	7
10	7	1	40.25	Pagado	QR-E9A9E02F304F	2026-08-05 21:58:32.092591	7
11	6	1	69.00	Asistió	QR-EF1E737911C0	2026-08-05 22:34:15.261585	8
7	6	1	69.00	Asistió	QR-C963CE1A91BB	2026-08-04 19:21:15.398345	2
\.


--
-- TOC entry 5168 (class 0 OID 132228)
-- Dependencies: 235
-- Data for Name: suspension_tour; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.suspension_tour (idsuspension, idtour, motivo, fecha_suspension, texto_apelacion, fecha_apelacion, fecha_habilitacion) FROM stdin;
\.


--
-- TOC entry 5170 (class 0 OID 132239)
-- Dependencies: 237
-- Data for Name: tour; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.tour (idtour, idasociado, idclasificacion, nombre, descripcion, cupos_totales, cupos_disponibles, precio, fecha_inicio, fecha_retorno, ubicacion_maps, estado, iddestino) FROM stdin;
3	1	4	Cuenca Patrimonio Cultural	Visita guiada por el casco colonial de Cuenca, catedrales, el río Tomebamba y talleres de sombreros de paja toquilla.	20	19	30.00	2026-09-19 00:00:00	2026-09-19 00:00:00	https://maps.google.com/?q=Cuenca+Centro+Historico	Disponible	3
8	1	4	Otavalo: Mercado Indígena	Visita al mercado artesanal de Otavalo, la laguna de San Pablo y comunidades textiles kichwas.	25	25	20.00	2026-09-20 00:00:00	2026-09-20 00:00:00	https://maps.google.com/?q=Otavalo+Mercado	Disponible	29
1	5	4	Quito Colonial y Teleférico	Recorrido por el Centro Histórico de Quito, la Plaza Grande y ascenso en el TelefériQo con vista a los volcanes.	20	18	25.00	2026-09-05 00:00:00	2026-09-05 00:00:00	https://maps.google.com/?q=Centro+Historico+Quito	Disponible	1
2	5	2	Baños: Aventura Extrema	Puenting, ciclismo hacia la Ruta de las Cascadas y visita a la Casa del Árbol frente al Tungurahua.	15	14	45.00	2026-09-12 00:00:00	2026-09-13 00:00:00	https://maps.google.com/?q=Banos+de+Agua+Santa	Disponible	25
4	2	3	Galápagos: Fauna Única	Navegación entre islas, snorkel con lobos marinos y avistamiento de tortugas gigantes e iguanas marinas.	12	9	350.00	2026-10-01 00:00:00	2026-10-05 00:00:00	https://maps.google.com/?q=Puerto+Baquerizo+Moreno	Disponible	24
5	4	1	Montañita: Playa y Surf	Clases de surf, atardecer en la playa y recorrido por el malecón del pueblo surfista más famoso del país.	15	11	40.00	2026-09-26 00:00:00	2026-09-27 00:00:00	https://maps.google.com/?q=Montanita+Ecuador	Disponible	27
7	4	1	Manta y sus Playas del Pacífico	Paseo en lancha, degustación de ceviche manabita y tarde de playa en Murciélago.	18	15	35.00	2026-10-03 00:00:00	2026-10-03 00:00:00	https://maps.google.com/?q=Manta+Ecuador	Disponible	26
6	3	5	Tena: Ríos y Selva Amazónica	Rafting en el río Napo, caminata por senderos de selva y visita a una comunidad Kichwa.	10	8	60.00	2026-10-10 00:00:00	2026-10-11 00:00:00	https://maps.google.com/?q=Tena+Napo	Disponible	18
\.


--
-- TOC entry 5187 (class 0 OID 0)
-- Dependencies: 220
-- Name: agencia_turistica_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.agencia_turistica_id_seq', 6, true);


--
-- TOC entry 5188 (class 0 OID 0)
-- Dependencies: 222
-- Name: clasificacion_idclasificacion_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.clasificacion_idclasificacion_seq', 5, true);


--
-- TOC entry 5189 (class 0 OID 0)
-- Dependencies: 224
-- Name: cliente_idcliente_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.cliente_idcliente_seq', 8, true);


--
-- TOC entry 5190 (class 0 OID 0)
-- Dependencies: 226
-- Name: destino_iddestino_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.destino_iddestino_seq', 30, true);


--
-- TOC entry 5191 (class 0 OID 0)
-- Dependencies: 228
-- Name: imagen_tour_idimagen_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.imagen_tour_idimagen_seq', 19, true);


--
-- TOC entry 5192 (class 0 OID 0)
-- Dependencies: 230
-- Name: opinion_idopinion_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.opinion_idopinion_seq', 5, true);


--
-- TOC entry 5193 (class 0 OID 0)
-- Dependencies: 232
-- Name: personal_interno_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.personal_interno_id_seq', 10, true);


--
-- TOC entry 5194 (class 0 OID 0)
-- Dependencies: 234
-- Name: reserva_idreserva_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.reserva_idreserva_seq', 11, true);


--
-- TOC entry 5195 (class 0 OID 0)
-- Dependencies: 236
-- Name: suspension_tour_idsuspension_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.suspension_tour_idsuspension_seq', 4, true);


--
-- TOC entry 5196 (class 0 OID 0)
-- Dependencies: 238
-- Name: tour_idtour_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.tour_idtour_seq', 9, true);


--
-- TOC entry 4960 (class 2606 OID 132299)
-- Name: agencia_turistica asociados_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.agencia_turistica
    ADD CONSTRAINT asociados_pkey PRIMARY KEY (idasociado);


--
-- TOC entry 4962 (class 2606 OID 132301)
-- Name: agencia_turistica asociados_ruc_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.agencia_turistica
    ADD CONSTRAINT asociados_ruc_key UNIQUE (ruc);


--
-- TOC entry 4964 (class 2606 OID 132303)
-- Name: clasificacion clasificacion_nombre_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.clasificacion
    ADD CONSTRAINT clasificacion_nombre_key UNIQUE (nombre);


--
-- TOC entry 4966 (class 2606 OID 132305)
-- Name: clasificacion clasificacion_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.clasificacion
    ADD CONSTRAINT clasificacion_pkey PRIMARY KEY (idclasificacion);


--
-- TOC entry 4968 (class 2606 OID 132307)
-- Name: cliente cliente_correo_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cliente
    ADD CONSTRAINT cliente_correo_key UNIQUE (correo);


--
-- TOC entry 4970 (class 2606 OID 132309)
-- Name: cliente cliente_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cliente
    ADD CONSTRAINT cliente_pkey PRIMARY KEY (idcliente);


--
-- TOC entry 4972 (class 2606 OID 132311)
-- Name: destino destino_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.destino
    ADD CONSTRAINT destino_pkey PRIMARY KEY (iddestino);


--
-- TOC entry 4974 (class 2606 OID 132313)
-- Name: imagen_tour imagen_tour_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.imagen_tour
    ADD CONSTRAINT imagen_tour_pkey PRIMARY KEY (idimagen);


--
-- TOC entry 4976 (class 2606 OID 132315)
-- Name: opinion opinion_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.opinion
    ADD CONSTRAINT opinion_pkey PRIMARY KEY (idopinion);


--
-- TOC entry 4982 (class 2606 OID 132317)
-- Name: reserva reserva_codigo_qr_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reserva
    ADD CONSTRAINT reserva_codigo_qr_key UNIQUE (codigo_qr);


--
-- TOC entry 4984 (class 2606 OID 132319)
-- Name: reserva reserva_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reserva
    ADD CONSTRAINT reserva_pkey PRIMARY KEY (idreserva);


--
-- TOC entry 4986 (class 2606 OID 132321)
-- Name: suspension_tour suspension_tour_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.suspension_tour
    ADD CONSTRAINT suspension_tour_pkey PRIMARY KEY (idsuspension);


--
-- TOC entry 4988 (class 2606 OID 132323)
-- Name: tour tour_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tour
    ADD CONSTRAINT tour_pkey PRIMARY KEY (idtour);


--
-- TOC entry 4978 (class 2606 OID 132325)
-- Name: personal_interno usuario_correo_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.personal_interno
    ADD CONSTRAINT usuario_correo_key UNIQUE (correo);


--
-- TOC entry 4980 (class 2606 OID 132327)
-- Name: personal_interno usuario_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.personal_interno
    ADD CONSTRAINT usuario_pkey PRIMARY KEY (idusuario);


--
-- TOC entry 4997 (class 2620 OID 132328)
-- Name: reserva trg_descontar_cupos; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_descontar_cupos AFTER INSERT ON public.reserva FOR EACH ROW EXECUTE FUNCTION public.fn_actualizar_cupos_tour();


--
-- TOC entry 4989 (class 2606 OID 132329)
-- Name: imagen_tour fk_imagen_tour; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.imagen_tour
    ADD CONSTRAINT fk_imagen_tour FOREIGN KEY (idtour) REFERENCES public.tour(idtour) ON DELETE CASCADE;


--
-- TOC entry 4990 (class 2606 OID 132334)
-- Name: opinion fk_opinion_reserva; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.opinion
    ADD CONSTRAINT fk_opinion_reserva FOREIGN KEY (idreserva) REFERENCES public.reserva(idreserva) ON DELETE CASCADE;


--
-- TOC entry 4991 (class 2606 OID 132339)
-- Name: reserva fk_reserva_cliente; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reserva
    ADD CONSTRAINT fk_reserva_cliente FOREIGN KEY (idcliente) REFERENCES public.cliente(idcliente) ON DELETE CASCADE;


--
-- TOC entry 4992 (class 2606 OID 132344)
-- Name: reserva fk_reserva_tour; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reserva
    ADD CONSTRAINT fk_reserva_tour FOREIGN KEY (idtour) REFERENCES public.tour(idtour) ON DELETE CASCADE;


--
-- TOC entry 4994 (class 2606 OID 132349)
-- Name: tour fk_tour_asociado; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tour
    ADD CONSTRAINT fk_tour_asociado FOREIGN KEY (idasociado) REFERENCES public.agencia_turistica(idasociado) ON DELETE CASCADE;


--
-- TOC entry 4995 (class 2606 OID 132354)
-- Name: tour fk_tour_clasificacion; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tour
    ADD CONSTRAINT fk_tour_clasificacion FOREIGN KEY (idclasificacion) REFERENCES public.clasificacion(idclasificacion) ON DELETE RESTRICT;


--
-- TOC entry 4996 (class 2606 OID 132359)
-- Name: tour fk_tour_destino; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tour
    ADD CONSTRAINT fk_tour_destino FOREIGN KEY (iddestino) REFERENCES public.destino(iddestino) ON DELETE RESTRICT;


--
-- TOC entry 4993 (class 2606 OID 132364)
-- Name: suspension_tour suspension_tour_idtour_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.suspension_tour
    ADD CONSTRAINT suspension_tour_idtour_fkey FOREIGN KEY (idtour) REFERENCES public.tour(idtour) ON DELETE CASCADE;


-- Completed on 2026-10-22 23:54:10

--
-- PostgreSQL database dump complete
--

\unrestrict 0F4hNWrk1cQGP58xJpm981M5g1PnytKKSM3YhFFcFyXmWdmUZHR82NlKrdpgjdj

