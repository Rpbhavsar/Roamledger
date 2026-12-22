import { pool } from '../src/config/db.js';

const [columns] = await pool.query(
  "SELECT table_name,column_name,ordinal_position,column_type,is_nullable,column_default,extra FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name IN ('trips','trip_members','transactions','users','currencies') ORDER BY table_name,ordinal_position",
);
const [keys] = await pool.query(
  "SELECT table_name,constraint_name,column_name,referenced_table_name,referenced_column_name FROM information_schema.key_column_usage WHERE table_schema=DATABASE() AND table_name IN ('trips','trip_members','transactions','users','currencies') ORDER BY table_name,constraint_name,ordinal_position",
);
const [deletionRules] = await pool.query(
  "SELECT table_name,constraint_name,delete_rule FROM information_schema.referential_constraints WHERE constraint_schema=DATABASE() AND table_name IN ('trips','trip_members','transactions') ORDER BY table_name,constraint_name",
);

console.log(JSON.stringify({ columns, keys, deletionRules }, null, 2));
await pool.end();
