String.prototype.toProperCase = function () {
    return this.replace(/\w\S*/g, function(txt){return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase();});
};
document.querySelectorAll(".changePluginStatus").forEach((button) => {
    button.addEventListener('click', (event) => {
        const changeStatus = {
            "enable": "disable",
            "disable": "enable"
        };
        if (!event.target.hasAttribute('disabled')) {
            const currentStatus = event.target.getAttribute("current-value");
            event.target.setAttribute("disabled", "disabled")
            fetch(event.target.getAttribute(currentStatus + '-url'))
                .then((response) => {
                    if (response.status === 204 || response.status === 409) {
                        event.target.innerText = changeStatus[currentStatus].toProperCase();
                        event.target.setAttribute('current-value', changeStatus[currentStatus]);
                    }
                    event.target.removeAttribute('disabled');
                });
        }
    });
});