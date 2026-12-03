import { obtenerUsuariosRepo, eliminarUsuarioRepo } from '../../repositories/superadmin/usuarios.repository.js';

export const listarUsuarios = async (req, res) => {
  try {
    const usuarios = await obtenerUsuariosRepo();
    return res.status(200).json(usuarios);
  } catch (error) {
    console.error('Error al listar usuarios:', error);
    return res.status(500).json({ mensaje: 'Error interno al obtener los usuarios' });
  }
};

export const eliminarUsuario = async (req, res) => {
  const { idusuario } = req.params;
  try {
    const usuarioEliminado = await eliminarUsuarioRepo(idusuario);
    if (!usuarioEliminado) {
      return res.status(404).json({ mensaje: 'Usuario no encontrado' });
    }
    return res.status(200).json({ mensaje: 'Usuario eliminado correctamente', usuario: usuarioEliminado });
  } catch (error) {
    console.error('Error al eliminar usuario:', error);
    return res.status(500).json({ mensaje: 'Error interno al eliminar el usuario' });
  }
};
