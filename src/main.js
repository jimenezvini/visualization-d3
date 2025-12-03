import { DataService } from "./data.js";
import { line_plot, bar_plot, map_plot } from "./plots.js";

window.onload = async () => {

    const data_service = new DataService();
    await data_service.init();
    await data_service.loadData('pandemic', { key: `pandemic`, url: `data/cases.csv` }, 'csv');
    
    const margin = { top: 20, right: 180, bottom: 50, left: 60 };
    const width = 1000 - margin.left - margin.right;
    const height = 500 - margin.top - margin.bottom;

    const all_cases_sql = `
        SELECT
            country,
            date,
            cases
        FROM pandemic; 
            `;

    const all_cases_data = await data_service.query(all_cases_sql);

    const casses_grouped_sql = `
        SELECT
            country,
            ROUND(SUM(cases)) AS total
        FROM pandemic
        GROUP BY country
        ORDER BY total DESC;
    `;
    
    const casses_grouped_data = await data_service.query(casses_grouped_sql);
    
    line_plot(all_cases_data, casses_grouped_data, margin);
    bar_plot(casses_grouped_data);
    map_plot(casses_grouped_data);

};
