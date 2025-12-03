
import { loadDb } from './config';

export class DataService {
    async init() {
        this.db = await loadDb();
        this.conn = await this.db.connect();
    }

    async loadData(table_name, file_path, type) {
        if (!this.db || !this.conn)
            throw new Error('Database not initialized. Please call init() first.');

        const files = [];

        files.push(file_path);

        const res = await fetch(files[files.length - 1].url);
        await this.db.registerFileBuffer(files[files.length - 1].key, new Uint8Array(await res.arrayBuffer()));
        
        if (type === 'csv') {
            await this.conn.query(`
                CREATE TABLE ${table_name} AS
                    SELECT * 
                    FROM read_csv([${files.map(d => d.key).join(",")}], quote='"');
            `);
        } else if (type === 'json') {
            await this.conn.query(`
                CREATE TABLE ${table_name} AS
                    SELECT * 
                    FROM read_json([${files.map(d => d.key).join(",")}]);
            `);
        }
        else{
            throw new Error('Type not recognized.');
        }
    }

    async query(sql) {
        if (!this.db || !this.conn)
            throw new Error('Database not initialized. Please call init() first.');

        let result = await this.conn.query(sql);
        return result.toArray().map(row => row.toJSON());
    }

    async test(limit = 10) {
        if (!this.db || !this.conn)
            throw new Error('Database not initialized. Please call init() first.');

        const sql = `
                SELECT * 
                FROM ${this.table}
                LIMIT ${limit}
            `;

        return await this.query(sql);
    }
}