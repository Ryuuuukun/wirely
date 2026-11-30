export class UIComponentImpl {
    constructor(value, tag) {
        this.value = value;
        this.tag = tag;
    }
}

export function UIComponent({ schema, tag } = { }) {
    return (...args) => new UIComponentImpl(schema?.(...args), tag);
}
