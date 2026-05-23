// Para ejecutar esto:
// 0. Asegúrate de tener Node.js instalado
// 1. npm install sequelize sqlite3
//  1.1 Si quieres usar MySQL, instala mysql2 y cambia la configuración de conexión
// 2. node models/index.js


const {Model, DataTypes, Op, Sequelize} = require('sequelize');

const connection = new Sequelize("sqlite:sprotfify.sqlite", {
    logging: false
});

// const connection = new Sequelize("sprotify", "root", "keyrock2020", {
//     host: "localhost",
//     port: 3306,
//     dialect: "mysql",
//     logging: false
// });


class Artist extends Model {}
Artist.init({
    id: { 
        type: DataTypes.INTEGER, 
        autoIncrement: true, 
        primaryKey: true 
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false,
    }
}, { sequelize: connection, modelName: 'artist' });

class Song extends Model {}
Song.init({
    id: { 
        type: DataTypes.INTEGER, 
        autoIncrement: true, 
        primaryKey: true 
    },
    title: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    duration: {
        type: DataTypes.INTEGER,
        allowNull: false,
    }
}, { sequelize: connection, modelName: 'song' });

class Album extends Model {}
Album.init({
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    title: {
        type: DataTypes.STRING,
        allowNull: false
    },
    year: DataTypes.INTEGER
}, { sequelize: connection, modelName: 'album' });

class Attachment extends Model {}
Attachment.init({
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    filename: {
        type: DataTypes.STRING,
        allowNull: false
    }
}, { sequelize: connection, modelName: 'attachment' });


class Genre extends Model {}
Genre.init({
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    name: {
        type: DataTypes.STRING,
        unique: true,
        allowNull: false
    }
}, { sequelize: connection, modelName: 'genre' });

Artist.hasMany(Song, { foreignKey: 'artistId', as: 'songs', onDelete: 'CASCADE' });
Song.belongsTo(Artist, { foreignKey: 'artistId', as: 'artist' });

// 1:N → Album tiene muchas Songs
Album.hasMany(Song, { foreignKey: 'albumId', as: 'songs' });
Song.belongsTo(Album, { foreignKey: 'albumId', as: 'album' });
// 1:N → Song tiene muchos Attachments
Song.hasMany(Attachment, { foreignKey: 'songId', as: 'attachments' });
Attachment.belongsTo(Song, { foreignKey: 'songId', as: 'song' });

// N:M → Song <-> Genre
Song.belongsToMany(Genre, {
    through: 'SongGenres',
    as: 'genres',
    foreignKey: 'songId',
    otherKey: 'genreId'
});

Genre.belongsToMany(Song, {
    through: 'SongGenres',
    as: 'songs',
    foreignKey: 'genreId',
    otherKey: 'songId'
});




(async () => {
    await connection.sync({ force: true });
    console.log("DB lista\n");


    ///// PARA CREAR 
    var artista1 = Artist.build({
        name: "Bad Bunny"
    });
    await artista1.save();

    var artista2 = await Artist.create({
        name: "Aitana"
    });

    await Song.bulkCreate([
        { title: "Cibertrack", artistId: artista1.id, duration: 180 },
        { title: "Monaco", artistId: artista1.id, duration: 180},
        { title: "Cafe con ron", artistId: artista1.id, duration: 180}
    ]);

    await artista2.createSong({ title: "Superestrella", duration: 200});

    // Attachments (1:N)
    await Attachment.bulkCreate([
        { filename: "get_lucky.mp3", songId: 1 },
        { filename: "cover.jpg", songId: 1 }
    ]);

    // Géneros (N:M)
    const genre1 = await Genre.create({ name: "Reggaeton" });
    const genre2 = await Genre.create({ name: "Pop" });

    var song1 = await Song.findByPk(1);
    var song2 = await Song.findByPk(4);
    await song1.addGenres([genre1, genre2]);
    await song2.addGenre(genre1);


    //// PARA BUSCAR
    var cancion1 = await Song.findByPk(1);

    var cancion2 = await Song.findOne({ 
        where: {
            title: { [Op.like]: "%Monac%" }
        }
    });
    console.log(cancion2.toJSON());

    var pagina = 2;
    var canciones = await Song.findAll({
        where: {
            artistId: 1
        },
        limit: 10,
        offset: (pagina - 1) * 10
    });

    //console.log(canciones)


       // ==============================================
    // EAGER LOADING
    // ==============================================

    // Genera varias canciones (ejemplo rápido)
    for (let i = 0; i < 50; i++) {
        await Song.create({
            title: "Song " + i,
            duration: 200,
            artistId: 1
        });
    }

    console.time("Eager loading");
    const eager = await Song.findAll({
        include: [
            { model: Artist, as: 'artist' },
            { model: Album, as: 'album' },
            { model: Genre, as: 'genres' },
            { model: Attachment, as: 'attachments' }
        ]
    });

    for (const song of eager) {
        console.log("Eager → canción:", song.title);
        console.log("Eager → artista:", song.artist.name);
    }

    console.timeEnd("Eager loading");

    // ==============================================
    // LAZY LOADING
    // ==============================================

    console.time("Lazy loading");
    const lazy = await Song.findAll();

    for (const song of lazy) {
        const artist = await song.getArtist();
        const genres = await song.getGenres();
        const attachments = await song.getAttachments();
        const album = await song.getAlbum();

        console.log("Lazy → canción:", song.title);
        console.log("Lazy → artista:", artist.name);
    }

    console.timeEnd("Lazy loading");


    //// PARA UPDATE
    var cancion = await Song.findByPk(1);
    cancion.title = "Titi me pregunto";
    await cancion.save();    
    
    await Song.update(
        { title: "INSTANT CRUSH" },
        { where: { id: 2 } }
    );

    /// PARA DELETE
    var cancion = await Song.findByPk(1);
    await cancion.destroy();
    
    await Song.destroy({
        where: {
            title: { [Op.like]: "%CRUSH%" }
        }
    });

    await sequelize.close();

})();