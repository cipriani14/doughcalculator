/* All weights are in grams. Percentages are of the total flour, except yeast (see below). */
const EXTRA_DOUGH = 1.05;     // make 5% more than the dough balls need
const POOLISH_SHARE = 0.20;   // poolish weight, as a share of the total flour
const POOLISH_YEAST = 0.25;   // yeast in the poolish, as a % of the poolish flour

/** Works out the recipe. `yeast` is a % of the main dough's flour. */
function recipe({ balls, size, hydration, salt, yeast }) {
    const needed = balls * size;
    const totalFlour = needed * EXTRA_DOUGH / ((100 + hydration + salt) / 100);

    // The poolish is half flour, half water
    const poolishFlour = totalFlour * POOLISH_SHARE / 2;
    const poolishWater = poolishFlour;
    const poolishYeast = poolishFlour * POOLISH_YEAST / 100;

    const totalWater = totalFlour * hydration / 100;
    const mainFlour = totalFlour - poolishFlour;
    const mainWater = totalWater - poolishWater;
    const mainYeast = mainFlour * yeast / 100;
    const saltWeight = totalFlour * salt / 100;

    const totalYeast = poolishYeast + mainYeast;
    const totalDough = totalFlour + totalWater + saltWeight + totalYeast;
    return { poolishFlour, poolishWater, poolishYeast, mainFlour, mainWater, mainYeast, saltWeight, totalFlour, totalWater, totalYeast, totalDough, leftover: totalDough - needed };
}

function setUpPage() {
    const TWO_DECIMALS = ['poolishYeast', 'mainYeast', 'totalYeast', 'saltWeight'];
    const inputs = [...document.querySelectorAll('.stepper input')];
    const note = document.getElementById('note');

    function problemWith(input) {
        const value = input.valueAsNumber;
        const inRange = value >= Number(input.min) && value <= Number(input.max);
        if (input.id === 'balls') return inRange && Number.isInteger(value) ? '' : `Dough balls needs a whole number from 1 to ${input.max}.`;
        if (input.id === 'size') return inRange && value > 0 ? '' : `Ball size needs a number above 0, up to ${input.max}.`;
        return inRange ? '' : `${input.labels[0].textContent} needs a number from ${input.min} to ${input.max}.`;
    }

    function update() {
        let problem = '';
        inputs.forEach(input => {
            const found = problemWith(input);
            if (found) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
            problem ||= found;
        });

        const values = Object.fromEntries(inputs.map(input => [input.id, input.valueAsNumber]));
        const result = problem ? null : recipe(values);
        document.querySelectorAll('[data-out]').forEach(cell => {
            const name = cell.dataset.out;
            cell.textContent = result ? `${result[name].toFixed(TWO_DECIMALS.includes(name) ? 2 : 0)} g` : '–';
        });
        note.classList.toggle('error', Boolean(problem));
        note.textContent = problem || `Makes ${values.balls} ${values.balls === 1 ? 'ball' : 'balls'} of ${values.size}\u00a0g, with about ${result.leftover.toFixed(0)}\u00a0g left over.`;
        if (!problem) try { localStorage.setItem('dough', JSON.stringify(values)); } catch (e) {}
    }

    // Bring back the last amounts used on this device
    try {
        const saved = JSON.parse(localStorage.getItem('dough')) || {};
        inputs.forEach(input => { if (Number.isFinite(saved[input.id])) input.value = saved[input.id]; });
    } catch (e) {}

    document.getElementById('inputs').addEventListener('input', update);
    document.querySelectorAll('[data-step]').forEach(button => button.addEventListener('click', () => {
        const input = button.parentElement.querySelector('input');
        if (button.dataset.step === '1') input.stepUp(); else input.stepDown();
        update();
    }));
    document.getElementById('reset').addEventListener('click', () => {
        inputs.forEach(input => { input.value = input.defaultValue; });
        update();
    });
    update();

    // Tell the site embedding this page how tall it is, so the frame can fit it
    if (window.self !== window.top) {
        const report = () => window.parent.postMessage({ type: 'doughcalculator:height', height: Math.ceil(document.body.getBoundingClientRect().height) }, '*');
        new ResizeObserver(report).observe(document.body);
        window.addEventListener('message', event => {
            if (event.source !== window.parent) return;
            if (event.data?.type === 'doughcalculator:measure') report();
            // The other site may have its own light and dark switch
            if (event.data?.type === 'doughcalculator:mode' && ['light', 'dark'].includes(event.data.mode)) document.documentElement.dataset.mode = event.data.mode;
        });
    }
}

if (typeof document !== 'undefined') setUpPage();
if (typeof module !== 'undefined') module.exports = recipe;
