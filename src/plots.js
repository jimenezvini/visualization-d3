import * as d3 from 'd3';

export function line_plot(
    data,
    data_grouped_country,
    margin = { top: 20, right: 30, bottom: 50, left: 60 },
    width = 800 - margin.left - margin.right,
    height = 400 - margin.top - margin.bottom
) {

    const dataLimite = new Date("2023-12-31");
    const dataCortada = data.filter((d) => d.date <= dataLimite);

    const countrySelect = d3.select("#countrySelect");

    countrySelect
        .selectAll("option")
        .data(data_grouped_country)
        .enter()
        .append("option")
        .attr("value", (d) => d.country)
        .text((d) => d.country);

    const svgBase = d3
        .select("#vis1_linhas")
        .append("svg")
        .attr("width", width + margin.left + margin.right)
        .attr("height", height + margin.top + margin.bottom);

    const svg = svgBase
        .append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    function updateChart() {
        const selectedCountries = Array.from(countrySelect.node().selectedOptions).map(
            (d) => d.value
        );

        if (selectedCountries.length === 0) return;

        const filteredData = dataCortada.filter((d) =>
            selectedCountries.includes(d.country)
        );

        const groupedData = d3.group(filteredData, (d) => d.country);

        const x = d3
            .scaleTime()
            .domain(d3.extent(filteredData, (d) => d.date))
            .range([0, width]);

        const y = d3
            .scaleLinear()
            .domain([0, d3.max(filteredData, (d) => d.cases)])
            .range([height, 0]);

        const color = d3.scaleOrdinal(d3.schemeCategory10).domain(selectedCountries);

        svg.selectAll("*").remove();

        svg.append("g")
            .attr("transform", `translate(0,${height})`)
            .call(d3.axisBottom(x).ticks(5));

        svg.append("g").call(d3.axisLeft(y).tickFormat(d3.format("~s")));

        const lineGenerator = d3
            .line()
            .x((d) => x(d.date))
            .y((d) => y(d.cases));

        svg
            .selectAll(".line")
            .data(groupedData)
            .join("path")
            .attr("class", "line")
            .attr("fill", "none")
            .attr("stroke", (d) => color(d[0]))
            .attr("stroke-width", 2)
            .attr("d", (d) => lineGenerator(d[1]));

        svg.selectAll(".legend").remove();

        const legend = svg.append("g")
            .attr("class", "legend")
            .attr("transform", `translate(${width + 20}, 20)`);

        legend.append("rect")
            .attr("width", 150)
            .attr("height", selectedCountries.length * 25 + 25)
            .attr("fill", "#f8f8f8")
            .attr("stroke", "#ccc")
            .attr("rx", 6)
            .attr("ry", 6)
            .style("filter", "drop-shadow(0px 1px 2px rgba(0,0,0,0.15))");

        legend.append("text")
            .attr("x", 10)
            .attr("y", 15)
            .text("Países")
            .style("font-size", "12px")
            .style("font-weight", "bold")
            .style("fill", "#333");

        const items = legend.selectAll(".legend-item")
            .data(selectedCountries)
            .enter()
            .append("g")
            .attr("class", "legend-item")
            .attr("transform", (d, i) => `translate(10, ${i * 22 + 30})`);

        items.append("rect")
            .attr("width", 14)
            .attr("height", 14)
            .attr("fill", d => color(d))
            .attr("stroke", "#444");

        items.append("text")
            .attr("x", 22)
            .attr("y", 11)
            .style("font-size", "12px")
            .style("fill", "#333")
            .text(d => d);
    }

    countrySelect.on("change", updateChart);

    d3.select("#countrySelect")
        .selectAll("option")
        .property("selected", (d, i) => i < 5);

    updateChart();
}


export function bar_plot(data, margin = { top: 20, right: 50, bottom: 50, left: 60 }, width = 800 - margin.left - margin.right, height = 400 - margin.top - margin.bottom, formatNumber = d3.format(",")) {
    const top10 = data.slice(0, 10);

    const svg = d3
        .select("#vis2_barras")
        .append("svg")
        .attr("width", width + margin.left + margin.right)
        .attr("height", height + margin.top + margin.bottom)
        .append("g")
        .attr("transform", `translate(${margin.left + 50},${margin.top})`);

    const x = d3
        .scaleLinear()
        .domain([0, top10[0].total])
        .range([0, width - 50]);

    const y = d3
        .scaleBand()
        .domain(top10.map((d) => d.country))
        .range([0, height])
        .padding(0.2);

    svg
        .append("g")
        .attr("transform", `translate(0,${height})`)
        .call(d3.axisBottom(x).tickFormat(d3.format("~s")).ticks(5));
    svg.append("g").call(d3.axisLeft(y));

    svg
        .selectAll(".bar")
        .data(top10)
        .join("rect")
        .attr("class", "bar")
        .attr("y", (d) => y(d.country))
        .attr("height", y.bandwidth())
        .attr("fill", "#6c5ce7")
        .attr("width", 0)
        .transition()
        .duration(1000)
        .attr("width", (d) => x(d.total));

    svg
        .selectAll(".label")
        .data(top10)
        .join("text")
        .attr("y", (d) => y(d.country) + y.bandwidth() / 2 + 4)
        .attr("x", (d) => x(d.total) + 5)
        .text((d) => formatNumber(d.total))
        .style("font-size", "10px")
        .attr("fill", "#333");
}

export async function map_plot(
    data,
    margin = { top: 0, right: 0, bottom: 0, left: 0 },
    width = 800 - margin.left - margin.right,
    height = 400 - margin.top - margin.bottom,
    formatNumber = d3.format(",")
) {

    const world = await d3.json("data/world.json");

    const countries = topojson.feature(
        world,
        world.objects.countries
    ).features;

    const dataMap = new Map();
    data.forEach(d => dataMap.set(d.country, Number(d.total)));

    const ranked = data
        .slice()
        .sort((a, b) => b.total - a.total);

    const rankMap = new Map();
    ranked.forEach((d, i) => rankMap.set(d.country, i + 1));

    const maxTotal = ranked[0]?.total || 1;

    const projection = d3.geoMercator()
        .scale(100)
        .translate([width / 2, height / 1.5]);

    const path = d3.geoPath().projection(projection);

    const svg = d3.select("#vis3_mapa")
        .append("svg")
        .attr("width", width + margin.left + margin.right)
        .attr("height", 450);

    const colorScale = d3.scaleSequential(d3.interpolateReds)
        .domain([1, maxTotal]);

    const tooltip = d3.select("#tooltip");

    svg.selectAll(".country")
        .data(countries)
        .join("path")
        .attr("class", "country")
        .attr("d", path)
        .attr("fill", d => {
            const total = dataMap.get(d.properties.name);
            return total ? colorScale(total) : "#ccc";
        })
        .on("mouseover", (event, d) => {
            const name = d.properties.name;
            const total = dataMap.get(name);
            const rank = rankMap.get(name);

            let html = `<strong>${name}</strong><br>`;
            if (total) {
                html += `
                    Total: ${formatNumber(total)}<br>
                    Ranking: ${rank}º<br>`;
            } else {
                html += `Sem dados`;
            }

            tooltip
                .style("opacity", 1)
                .html(html)
                .style("left", event.pageX + 10 + "px")
                .style("top", event.pageY - 28 + "px");
        })
        .on("mouseout", () => tooltip.style("opacity", 0));
}
