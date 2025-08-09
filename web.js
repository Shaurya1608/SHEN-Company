// const scroll = new LocomotiveScroll({
//     el: document.querySelector('#main'),
//     smooth: true
// });
// var a=document.querySelector(".eeml");
// var b = a.getAttribute("data-imagi");
// console.log(b)
var elemC  = document.querySelector("#elem-container");
var fix =document.querySelector("#fixed-image")
var b = elemC.addEventListener("mouseenter", function(){
fix.style.display="block"
});
var b = elemC.addEventListener("mouseleave", function(){
fix.style.display="none"
});

var cl = document.querySelectorAll(".eeml")
cl.forEach(function(e){
e.addEventListener("mouseenter",function(){
    var v = e.getAttribute("data-imagi")
fix.style.backgroundImage=`url(${v})`
})
})

// var ne=document.querySelector("#design");
// var ha=ne.getAttribute("data-taab");
// console.log(ha)

var imbox = document.querySelector("#im");
var neha=document.querySelectorAll("#design")
neha.forEach(function(u){
u.addEventListener("click",function(){
    var aehn =u.getAttribute("data-taab")
    imbox.style.backgroundImage=`url(${aehn})`
})
})