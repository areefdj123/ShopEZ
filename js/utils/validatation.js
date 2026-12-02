export function validateCheckoutForm(formData){
    const errors = {}
    if(!formData.fullName || formData.fullName.trim().length < 3){
        errors.fullName = "Full name must be at least 3 characters."
    }
    const emailRegax = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    }
    if(!formData.address || formData.address.trim().length < 8){
        errors.address = "Please enter the complete street address."
    }
    if(!formData.city || formData.city.trim().length < 2){
        errors.city = "City name is required"
    }
    return{
        isValid: Object.keys(errors).length === 0,
        errors,
    };
}