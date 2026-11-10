// Repositorio genérico sencillo por si algún recurso necesita reutilizar estas operaciones.
class BaseRepository {
  constructor(model) {
    this.model = model;
  }

  async getAll() {
    return this.model.find({ deletedAt: null }).lean();
  }

  async getById(id) {
    return this.model.findOne({
      _id: id,
      deletedAt: null
    }).lean();
  }

  async create(data) {
    return this.model.create(data);
  }

  async updateById(id, data) {
    return this.model.findOneAndUpdate(
      {
        _id: id,
        deletedAt: null
      },
      { $set: data },
      {
        new: true,
        runValidators: true
      }
    ).lean();
  }

  async softDeleteById(id) {
    return this.model.findOneAndUpdate(
      {
        _id: id,
        deletedAt: null
      },
      { $set: { deletedAt: new Date() } },
      { new: true }
    ).lean();
  }

  async restoreDeleteById(id) {
    return this.model.findOneAndUpdate(
      {
        _id: id,
        deletedAt: { $type: 'date' }
      },
      { $set: { deletedAt: null } },
      {
        new: true,
        runValidators: true
      }
    ).lean();
  }

  async updateIsActiveById(id, isActive) {
    return this.model.findOneAndUpdate(
      {
        _id: id,
        deletedAt: null
      },
      { $set: { isActive } },
      {
        new: true,
        runValidators: true
      }
    ).lean();
  }

  async slugExists(slug, excludeId) {
    const filter = { slug };
    if (excludeId) filter._id = { $ne: excludeId };
    return Boolean(await this.model.exists(filter));
  }
}

module.exports = BaseRepository;
