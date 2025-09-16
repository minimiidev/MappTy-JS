

const form = document.querySelector('.form');
const containerWorkouts = document.querySelector('.workouts');
const inputType = document.querySelector('.form__input--type');
const inputDistance = document.querySelector('.form__input--distance');
const inputDuration = document.querySelector('.form__input--duration');
const inputCadence = document.querySelector('.form__input--cadence');
const inputElevation = document.querySelector('.form__input--elevation');

class Workout {
    date = new Date();
    id = (Date.now() + '').slice(-10);


    constructor(coords, distance, duration) {
        this.coords = coords; // [lat, lon]
        this.distance = distance; //km / h
        this.duration = duration;


    }

    _setDescription() {
        // prettier-ignore
        const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

        this.description = `${this.type[0].toUpperCase()}${this.type.slice(1)} on ${months[this.date.getMonth()]} ${this.date.getDate()}`
    }
}

class Running extends Workout {
    type = "running"
    constructor(coords, distance, duration, cadence) {
        super(coords, distance, duration);
        this.cadence = cadence;
        this.calcPace()
        this._setDescription()
    }

    calcPace() {
        this.pace = this.duration / this.distance;
        return this.pace;
    }
}

class Cycling extends Workout {
    type = "cycling"
    constructor(coords, distance, duration, elevationGain) {
        super(coords, distance, duration);
        this.elevationGain = elevationGain;
        this.calcSpeed()
        this._setDescription()
    }

    calcSpeed() {
        this.speed = this.distance / (this.duration / 60);
        return this.speed
    }
}

// const run1 = new Running([39, -12], 5.2, 24, 178)
// const run2 = new Cycling([39, -12], 27, 95, 523)

// console.log(run1, run2)

///////////////////////////
// APP ARCHITECTURE
class App {
    #map;
    #mapEvent;
    #workouts = []

    constructor() {
        this._getPosition();

        this._getLocalStorage()

        form.addEventListener('submit', this._newWorkout.bind(this));
        inputType.addEventListener('change', this._toggleElevationField);

        containerWorkouts.addEventListener('click', this._moveToPopup.bind(this))
    }

    _getPosition() {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(this._loadMap.bind(this), function () {
                alert("No se pudo obtener la posicion")
            })
        }
    }

    _loadMap(position) {
        const { latitude, longitude } = position.coords
        const url = `https://www.google.com/maps/@${latitude},${longitude},15z?entry=ttu&g_ep=EgoyMDI1MDkwNy4wIKXMDSoASAFQAw%3D%3D`
        const coords = [latitude, longitude]

        this.#map = L.map('map').setView(coords, 15);

        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(this.#map);

        L.marker(coords).addTo(this.#map)
            .bindPopup('A pretty CSS popup.<br> Easily customizable.')
            .openPopup();

        this.#map.on("click", this._showForm.bind(this))
        this.#workouts.forEach(work => this._renderWorkMarker(work))
    }


    _showForm(mapE) {
        // Asignando a la variable global
        this.#mapEvent = mapE
        form.classList.remove("hidden");
        inputDistance.focus()
    }

    _hideForm() {
        inputDistance.value = inputDuration.value = inputCadence.value = inputElevation.value = "";

        form.style.display = "none";
        form.classList.add("hidden");
        setTimeout(() => (form.style.display = "grid"), 1000);
    }

    _toggleElevationField() {
        inputElevation.closest('.form__row').classList.toggle('form__row--hidden');
        inputCadence.closest('.form__row').classList.toggle('form__row--hidden');
    }

    _newWorkout(e) {
        const validInputs = (...inputs) => inputs.every(input => Number.isFinite(input))
        const allPositive = (...inputs) => inputs.every(input => input > 0)

        e.preventDefault();

        const type = inputType.value;
        const distance = +inputDistance.value;
        const duration = +inputDuration.value;
        const { lat, lng } = this.#mapEvent.latlng
        const coords = [lat, lng]

        let workout

        if (type === "running") {
            const cadence = +inputCadence.value;

            if (!validInputs(distance, duration, cadence) || !allPositive(distance, duration, cadence))
                return alert("Please enter a positive number")

            workout = new Running(coords, distance, duration, cadence);
        }

        if (type === "cycling") {
            const elevation = +inputElevation.value;

            if (!validInputs(distance, duration, elevation) || !allPositive(distance, duration, elevation))
                return alert("Please enter a positive number")

            workout = new Cycling(coords, distance, duration, elevation);
        }

        this.#workouts.push(workout)

        this._renderWorkMarker(workout)

        this._renderWorkout(workout)

        this._hideForm()

        this._setLocalStorage()

    }

    _setLocalStorage() {
        localStorage.setItem("workouts", JSON.stringify(this.#workouts))
    }

    _getLocalStorage() {
        const data = JSON.parse(localStorage.getItem("workouts"))

        if (!data) return

        this.#workouts = data

        this.#workouts.forEach(work => {
            this._renderWorkout(work)

        })
    }

    _renderWorkMarker(workout) {
        L.marker(workout.coords).addTo(this.#map)
            .bindPopup(L.popup({
                maxWidth: 250,
                minWidth: 100,
                autoClose: false,
                closeOnClick: false,
                className: `${workout.type}-popup`
            }))
            .setPopupContent(workout.description)
            .openPopup();
    }

    _renderWorkout(workout) {
        let html = `
            <li class="workout workout--${workout.type}" data-id="${workout.id}">
                <h2 class="workout__title">${workout.description}</h2>
                <div class="workout__details">
                    <span class="workout__icon">${workout.type === "running" ? "🏃‍♂️" : "🚴‍♀️"}</span>
                    <span class="workout__value">${workout.distance}</span>
                    <span class="workout__unit">km</span>
                </div>
                <div class="workout__details">
                    <span class="workout__icon">⏱</span>
                    <span class="workout__value">${workout.duration}</span>
                    <span class="workout__unit">min</span>
            </div>`;

        if (workout.type === "running") {
            html += `
                    <div class="workout__details">
                        <span class="workout__icon">⚡️</span>
                        <span class="workout__value">${workout.pace.toFixed(1)}</span>
                        <span class="workout__unit">min/km</span>
                    </div>
                    <div class="workout__details">
                        <span class="workout__icon">🦶🏼</span>
                        <span class="workout__value">${workout.cadence}</span>
                        <span class="workout__unit">spm</span>
                    </div>
                </li>
                `
        }

        if (workout.type === "cycling") {
            html += `
                    <div class="workout__details">
                        <span class="workout__icon">⚡️</span>
                        <span class="workout__value">${workout.speed.toFixed(1)}</span>
                        <span class="workout__unit">km/h</span>
                    </div>
                    <div class="workout__details">
                        <span class="workout__icon">⛰</span>
                        <span class="workout__value">${workout.elevationGain}</span>
                        <span class="workout__unit">m</span>
                    </div>
                </li>
                `
        }

        form.insertAdjacentHTML("afterend", html)
    }

    _moveToPopup(e) {
        const workoutEl = e.target.closest(".workout")

        if (!workoutEl) return

        const workout = this.#workouts.find(work => work.id === workoutEl.dataset.id)

        this.#map.setView(workout.coords, 15, {
            animate: true,
            pan: {
                duration: 1
            }
        }
        )
    }

    reset() {
        localStorage.removeItem("workouts")
        location.reload()
    }
}

const app = new App();



