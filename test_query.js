require('dotenv').config()
const { Pool } = require('pg')

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL })
  const res = await pool.query(`
    SELECT q.id, q.type, q.content, 
           (SELECT json_agg(o.*) FROM "Option" o WHERE o."questionId" = q.id) as options
    FROM "Question" q 
    WHERE q.content::text LIKE '%Students are planting%'
    LIMIT 3
  `)
  console.log(JSON.stringify(res.rows, null, 2))
  await pool.end()
}

main().catch(console.error)
